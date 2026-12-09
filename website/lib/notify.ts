import { Resend } from "resend";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

const SENDER = `${SITE_NAME} <forms@agenticinsuranceprotocol.org>`;

type Notice = { subject: string; replyTo: string; fields: [string, string | null | undefined][] };

export async function notifyTeam({ subject, replyTo, fields }: Notice) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("RESEND_API_KEY is not set, so no email was sent for a saved request.");
    return;
  }
  const text = fields
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");
  try {
    const { error } = await new Resend(key).emails.send({ from: SENDER, to: [CONTACT_EMAIL], replyTo, subject, text });
    if (error) console.error("The email for a saved request was not sent.", error.name);
  } catch (error) {
    console.error("The email for a saved request was not sent.", error instanceof Error ? error.name : typeof error);
  }
}
