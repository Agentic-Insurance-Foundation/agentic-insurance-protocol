"use server";

import { database, queryFailure } from "@/db";
import { listingRequests } from "@/db/schema";
import { LISTING_LIMITS, checkableLicences, type ListingState, type ListingTextField, type ListingValues, type ServerCheck } from "@/lib/listings";
import { notifyTeam } from "@/lib/notify";
import { checkServer } from "@/lib/server-check";
import { CONTACT_EMAIL } from "@/lib/site";

const TEXT_FIELDS = Object.keys(LISTING_LIMITS) as ListingTextField[];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function checkListingServer(input: string): Promise<ServerCheck> {
  if (typeof input !== "string" || input.length > LISTING_LIMITS.domain) return { status: "invalid", message: "Enter a domain, such as pets.example.com." };
  return checkServer(input);
}

export async function requestListing(_state: ListingState, form: FormData): Promise<ListingState> {
  if (form.get("url")) return { status: "sent" };
  const values = Object.fromEntries(
    TEXT_FIELDS.map((name) => {
      const value = form.get(name);
      return [name, typeof value === "string" ? value.trim() : ""];
    }),
  ) as ListingValues;
  const fail = (message: string): ListingState => ({ status: "error", message, values });
  if (!values.firstName || !values.lastName) return fail("Fill in each field that is not optional.");
  if (!EMAIL.test(values.email)) return fail("Enter a valid email address.");
  if (TEXT_FIELDS.some((field) => values[field].length > LISTING_LIMITS[field])) return fail("One of the answers is too long.");

  const check = await checkServer(values.domain);
  if (check.status !== "checked" || !check.passed || !check.sellerInfo) {
    return fail("Your server does not pass the checks now. Go back to the first step, and check it again.");
  }
  const { domain, sellerInfo } = check;
  if (checkableLicences(sellerInfo).length === 0) return fail("Your server declares no licence in a country that the registry covers.");

  const db = database();
  if (!db) {
    console.error("DATABASE_URL is not set, so a listing request was not saved.");
    return fail(`We could not save your request. Write to ${CONTACT_EMAIL}.`);
  }
  try {
    await db.insert(listingRequests).values({
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      company: sellerInfo.legalName,
      website: `https://${domain}`,
      server: `https://${domain}/.well-known/aip.json`,
      countries: sellerInfo.countries,
      role: sellerInfo.roles.join(", "),
      registerNumbers: sellerInfo.licences.map((licence) => `${licence.country} ${licence.register} ${licence.identifier}`).join("; "),
      message: values.message || null,
    });
  } catch (error) {
    console.error("A listing request was not saved.", queryFailure(error));
    return fail(`We could not save your request. Try again, or write to ${CONTACT_EMAIL}.`);
  }
  await notifyTeam({
    subject: `Listing request: ${sellerInfo.legalName}`,
    replyTo: values.email,
    fields: [
      ["Name", `${values.firstName} ${values.lastName}`],
      ["Email", values.email],
      ["Company", sellerInfo.legalName],
      ["Website", `https://${domain}`],
      ["Countries", sellerInfo.countries.join(", ")],
      ["Roles", sellerInfo.roles.join(", ")],
      ["Licences", sellerInfo.licences.map((licence) => `${licence.country} ${licence.register} ${licence.identifier}`).join("; ")],
      ["Message", values.message],
    ],
  });
  return { status: "sent" };
}
