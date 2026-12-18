
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  ceo as fallbackCeo,
  advisors as fallbackAdvisors,
  cfLeads as fallbackCfLeads,
  techLeads as fallbackTechLeads,
} from '../team.js';

const emptyData = {
  ceo: fallbackCeo,
  advisors: fallbackAdvisors,
  cfLeads: fallbackCfLeads,
  techLeads: fallbackTechLeads,
  organizations: [],
  loading: true,
  error: '',
};

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/* ---------- Identify the team member's display group ---------- */

function getGroup(member) {
  const group = normalize(member.display_group);

  // Check technology partners first.
  if (
    group.includes('tech') ||
    group.includes('ethtech')
  ) {
    return 'techLeads';
  }

  // Identify Continental Founders and nonprofit leadership.
  if (
    group.includes('cflead') ||
    group.includes('continentalfounder') ||
    group.includes('nonprofit') ||
    group === 'cf'
  ) {
    return 'cfLeads';
  }

  // General advisory and executive leadership.
  if (
    group.includes('advisor') ||
    group.includes('executive') ||
    group.includes('leadership')
  ) {
    return 'advisors';
  }

  return group;
}

/* ---------- Convert social links into the existing UI format ---------- */

function getSocialLinks(links) {
  if (!links) return [];

  if (Array.isArray(links)) return links;

  const iconNames = {
    linkedin: 'linkedin',
    facebook: 'facebook',
    instagram: 'instagram',
    twitter: 'twitter',
    x: 'twitter',
  };

  return Object.entries(links)
    .filter(([, url]) => typeof url === 'string' && url.trim())
    .map(([name, url]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      icon: iconNames[name.toLowerCase()] || name.toLowerCase(),
      url,
    }));
}

/* ---------- Convert Supabase records to the existing team format ---------- */

function mapMember(member, organizationMap) {
  const organization =
    organizationMap.get(member.organization_id) || null;

  return {
    ...member,
    photo: member.photo_url || '',
    org: organization?.name || '',
    bio: member.bio || '',
    remitTitle: member.remit_title || '',
    remit: Array.isArray(member.responsibilities)
      ? member.responsibilities
      : [],
    social: getSocialLinks(member.social_links),
  };
}

/* ---------- Fill gaps in a database record from the website's own copy ---------- */

// A database record can leave fields empty (no social links, photo, email or
// responsibilities yet). For those, keep what the website already has in
// team.js for the same person, so nothing disappears from the page.
const FILLABLE = ['photo', 'email', 'bio', 'remitTitle', 'remit', 'social', 'org', 'role'];

function isEmpty(value) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && !value.trim()) ||
    (Array.isArray(value) && value.length === 0)
  );
}

function withWebsiteDetails(member, websiteMembers) {
  const identity = normalize(member.slug || member.name);
  const name = normalize(member.name);
  const website = websiteMembers.find(
    (person) =>
      normalize(person.slug || person.name) === identity ||
      normalize(person.name) === name
  );
  if (!website) return member;

  const filled = { ...member };
  FILLABLE.forEach((field) => {
    if (isEmpty(filled[field]) && !isEmpty(website[field])) {
      filled[field] = website[field];
    }
  });
  // Keep the email field if the website has it, even when empty, so the
  // "Email" button logic still knows this person should have one.
  if (!('email' in filled) && 'email' in website) filled.email = website.email;
  return filled;
}

/* ---------- Merge database records with existing website records ---------- */

function mergeMembers(databaseMembers, fallbackMembers) {
  const combined = [
    ...databaseMembers,
    ...fallbackMembers,
  ];

  const seen = new Set();

  return combined.filter((member) => {
    const identity = normalize(member.slug || member.name);

    if (!identity || seen.has(identity)) {
      return false;
    }

    seen.add(identity);
    return true;
  });
}

/* ---------- Published Team Hook ---------- */

export function usePublishedTeam() {
  const [data, setData] = useState(emptyData);

  useEffect(() => {
    let active = true;

    async function loadPublishedTeam() {
      try {
        const [
          { data: memberRows, error: memberError },
          { data: organizationRows, error: organizationError },
        ] = await Promise.all([
          supabase
            .from('team_members')
            .select('*')
            .eq('is_published', true)
            .order('sort_order', { ascending: true }),

          supabase
            .from('partner_organizations')
            .select('id, name, slug, logo_url, is_published')
            .eq('is_published', true)
            .order('sort_order', { ascending: true }),
        ]);

        if (memberError) throw memberError;
        if (organizationError) throw organizationError;

        // Create an organization lookup using organization IDs.
        const organizationMap = new Map(
          (organizationRows || []).map((organization) => [
            organization.id,
            organization,
          ])
        );

        // Convert database records to the existing website format, keeping
        // the website's own details for anything the database leaves empty.
        const websiteMembers = [
          fallbackCeo,
          ...fallbackAdvisors,
          ...fallbackCfLeads,
          ...fallbackTechLeads,
        ];
        const mappedMembers = (memberRows || []).map((member) =>
          withWebsiteDetails(mapMember(member, organizationMap), websiteMembers)
        );

        // Identify the CEO.
        const databaseCeo = mappedMembers.find(
          (member) => member.is_ceo
        );

        // The CEO has her own card at the top, so she is left out of every
        // group below it, even when her record's group says "executive" or
        // "leadership" (otherwise she would appear twice in the chart).
        const ceoIdentity = normalize(
          (databaseCeo || fallbackCeo).slug || (databaseCeo || fallbackCeo).name
        );
        const ceoName = normalize((databaseCeo || fallbackCeo).name);
        const teamMembers = mappedMembers.filter(
          (member) =>
            !member.is_ceo &&
            normalize(member.slug || member.name) !== ceoIdentity &&
            normalize(member.name) !== ceoName
        );

        // Identify each team group.
        const databaseAdvisors = teamMembers.filter(
          (member) => getGroup(member) === 'advisors'
        );

        const databaseTechLeads = teamMembers.filter(
          (member) => getGroup(member) === 'techLeads'
        );

        const databaseCfLeads = teamMembers.filter(
          (member) => getGroup(member) === 'cfLeads'
        );

        if (!active) return;

        setData({
          ceo: databaseCeo
            ? databaseCeo
            : fallbackCeo,

          advisors: mergeMembers(
            databaseAdvisors,
            fallbackAdvisors
          ),

          techLeads: mergeMembers(
            databaseTechLeads,
            fallbackTechLeads
          ),

          cfLeads: mergeMembers(
            databaseCfLeads,
            fallbackCfLeads
          ),

          organizations: organizationRows || [],

          loading: false,
          error: '',
        });
      } catch (error) {
        console.error(
          'Published team could not be loaded:',
          error
        );

        if (!active) return;

        setData({
          ...emptyData,
          loading: false,
          error: error.message || 'Unable to load published team data.',
        });
      }
    }

    loadPublishedTeam();

    return () => {
      active = false;
    };
  }, []);

  return data;
}
