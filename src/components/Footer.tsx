import Link from "next/link";
import { SocialLinks } from "./SocialLinks";
import { CookieSettingsButton } from "./CookieBanner";
import { PRIVACY_URL } from "@/data/contact";
import { getContent } from "@/lib/content";

export async function Footer() {
  const { services, contact } = await getContent();
  const SERVICES = services.list;
  const PHONE = contact.phone;
  const ADDRESS = contact.address;
  return (
    <footer className="pc-footer">
      <p className="pc-footer__big">
        Boost your
        <br />
        <em>brand.</em>
      </p>
      <div className="pc-footer__cols">
        <div>
          <h2 className="ft-brand">Promo Communication</h2>
          Un brand di Promotergroup S.p.A.
          <br />
          P.IVA 13178771005
        </div>
        <div>
          <h2>Servizi</h2>
          {SERVICES.map((s, i) => (
            <span key={s.id}>
              {i > 0 && <br />}
              <Link href="/servizi">{s.name}</Link>
            </span>
          ))}
        </div>
        <div>
          <h2>Contatti</h2>
          <a href={PHONE.href}>{PHONE.label}</a>
          <br />
          {ADDRESS[0]}
          <br />
          {ADDRESS[1]}
          <br />
          <Link href="/contatti">Scrivici</Link>
        </div>
        <div>
          <h2>Social</h2>
          <SocialLinks />
        </div>
      </div>
      <div className="pc-footer__legal">
        <Link href={PRIVACY_URL}>Privacy e Cookie Policy</Link>
        <CookieSettingsButton className="ft-link" />
      </div>
    </footer>
  );
}
