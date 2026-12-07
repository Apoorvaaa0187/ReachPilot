
import { ArrowUpRight, MapPin, ExternalLink } from 'lucide-react';
import type { Founder } from '../../types';

export default function FounderCard({
  founder,
  onClick
}: {
  founder: Founder;
  onClick: () => void;
}) {
  const emailLabel = {
    provider_reported: 'Email result reported',
    verified: 'Email verified',
    unverified: 'Email unverified',
    unknown: 'Email unavailable'
  }[founder.emailStatus || 'unknown'];

  return (
    <button className="founder-card" onClick={onClick}>
      <div className="card-top">
        <div className="avatar">{founder.initials}</div>
        <span className="sector-tag">{founder.sector}</span>
      </div>

      <h3>{founder.name}</h3>
      <p className="role">
        {founder.role} · {founder.company}
      </p>

      <p className="bio">{founder.bio}</p>

      <div className="card-foot">
        <span>
          <MapPin size={13} /> {founder.city}, India
        </span>
        <ArrowUpRight size={17} />
      </div>

      <div className="founder-trust">
        <span>{emailLabel}</span>
        {founder.source && <span>Source: {founder.source}</span>}
      </div>

      <div className="founder-links">
        {founder.linkedinUrl && (
          <a
            href={founder.linkedinUrl}
            target="_blank"
            rel="noreferrer"
            onClick={e => e.stopPropagation()}
          >
            LinkedIn <ExternalLink size={12} />
          </a>
        )}

        {founder.website && (
          <a
            href={founder.website}
            target="_blank"
            rel="noreferrer"
            onClick={e => e.stopPropagation()}
          >
            Website <ExternalLink size={12} />
          </a>
        )}

        {founder.sourceUrl && (
          <a
            href={founder.sourceUrl}
            target="_blank"
            rel="noreferrer"
            onClick={e => e.stopPropagation()}
          >
            View source <ExternalLink size={12} />
          </a>
        )}
      </div>
    </button>
  );
}
