// src/components/public/footer/IntellectFooter.tsx
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { GlassLens } from '@/components/public/GlassLens';
import { FooterSheet } from '@/components/public/footer/FooterSheet';
import { SocialIcon } from '@/components/public/footer/SocialIcon';
import { socialHref, socialName } from '@/lib/socialLink';
import type { FooterComponentProps } from '@/types/header-footer.types';
import '@/styles/public-footer.css';

function pad(value: number, length = 2): string {
  return value.toString().padStart(length, '0');
}

/** On its own, so ticking every few milliseconds re-renders nothing else. */
function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 31);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="footer-intellect__clock" role="img" aria-label="Current time">
      <span className="footer-intellect__clock-time">
        {pad(now.getHours())}:{pad(now.getMinutes())}
      </span>
      <span className="footer-intellect__clock-sub">
        {pad(now.getSeconds())}:{pad(now.getMilliseconds(), 3)}
      </span>
    </div>
  );
}

/** One glass card, same material as the Skills cards. */
function Panel({ modifier, children }: { modifier: string; children: ReactNode }) {
  return (
    <section className={`intellect-glass intellect-clear-glass footer-intellect__panel footer-intellect__panel--${modifier}`}>
      <GlassLens bezel={36} strength={80} />
      {children}
    </section>
  );
}

/** Terminal-style footer on four glass cards: contact, connect, time, and about across the row below,
 * all on one full-width sheet. */
export function IntellectFooter({ profile, socials }: FooterComponentProps) {
  return (
    <>
      <FooterSheet />
      <div className="footer-intellect__columns">
        <Panel modifier="contact">
          <h2 className="footer-intellect__prompt">contact</h2>
          <div className="footer-intellect__pills">
            {profile.location && (
              <span className="footer-intellect__pill">
                <SocialIcon name="location" aria-hidden="true" />
                {profile.location}
              </span>
            )}
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="footer-intellect__pill">
                <SocialIcon name="email" aria-hidden="true" />
                {profile.email}
              </a>
            )}
            {profile.phone && (
              <a href={`tel:${profile.phone}`} className="footer-intellect__pill">
                <SocialIcon name="phone" aria-hidden="true" />
                {profile.phone}
              </a>
            )}
          </div>
        </Panel>

        {socials.length > 0 && (
          <Panel modifier="connect">
            <h2 className="footer-intellect__prompt">connect</h2>
            <div className="footer-intellect__pills">
              {socials.map((social) => (
                <a
                  key={social.platform}
                  href={socialHref(social)}
                  className="footer-intellect__pill"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <SocialIcon name={social.platform} aria-hidden="true" />
                  {socialName(social)}
                </a>
              ))}
            </div>
          </Panel>
        )}

        <Panel modifier="time">
          <h2 className="footer-intellect__prompt">time</h2>
          <Clock />
        </Panel>

        <Panel modifier="about">
          <h2 className="footer-intellect__prompt">about</h2>
          <div className="footer-intellect__about-row">
            <p className="footer-intellect__about">
              Portfolio of {profile.name}
              {profile.location && `, based in ${profile.location}`}
              <span className="footer-intellect__cursor" aria-hidden="true" />
            </p>
            <span className="footer-intellect__copyright">© {new Date().getFullYear()} | v1.0</span>
          </div>
        </Panel>
      </div>
    </>
  );
}

export default IntellectFooter;
