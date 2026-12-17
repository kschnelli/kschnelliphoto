import type { Metadata } from "next";
import { getSettings } from "@/lib/content";
import ContactForm from "./ContactForm";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const s = await getSettings();
  const details = [
    s.contact_email && (
      <a key="e" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>
    ),
    s.contact_phone && (
      <a key="p" href={`tel:${s.contact_phone.replace(/[^+\d]/g, "")}`}>{s.contact_phone}</a>
    ),
    s.contact_location && <span key="l">{s.contact_location}</span>,
  ].filter(Boolean);

  return (
    <div className="contact">
      <h1 className="page-title">{s.contact_title}</h1>
      {s.contact_intro && <p>{s.contact_intro}</p>}
      {details.length > 0 && (
        <ul className="contact-details">
          {details.map((d, i) => <li key={i}>{d}</li>)}
        </ul>
      )}
      <ContactForm success={s.contact_success} />
    </div>
  );
}
