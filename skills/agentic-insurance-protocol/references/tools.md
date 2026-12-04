# Tools

This file gives each tool of the registry and of the seller: when to call it, what to send, and what to do with each result. The types are in the AIP schema (draft 0.1). Each tool puts its result in `structuredContent`, and an error in `structuredContent.error` with `isError: true`. The same JSON is in `content` as text, so you can read it when your host shows you only `content`.

## Contents

- Order of the calls
- Registry: `get_country_rules`, `verify_licence`
- Seller: `aip.json` and `get_quote`
- Errors of the seller

## Order of the calls

```
registry  get_country_rules      rules of the country
seller    aip.json               who sells, its licences (a claim), its lines and mcp_url
registry  verify_licence         the website's domain, before any answer
seller    get_quote              the open questions (needs_input), then the offers
customer  continue_url            the seller's page, where the customer signs and pays
```

The registry gives no list of sellers. The customer names the seller, or you find it yourself. Check it before you send any answer of the customer.

## Registry

Every registry tool is read-only and needs no session. Send only the params below. The registry refuses any other param with an error, and it never needs the customer's name or answers.

### get_country_rules

Call it first, as soon as you know the country.

- **Params:** `country`, and `subdivision` and `line` when you know them.
- **Result:** `files`, a list of `RulesFile`. The file of the country comes first, then the file of the subdivision, then the file of the line, when they exist. Each file gives its `version`, `status` (`draft` or `endorsed`), `endorsed_by` and `content`.
- **Do:** follow every file. Keep the `country`, the `subdivision` or `line`, and the `version` of each one for the evidence.
- **Error `country_not_covered`:** no rules file exists for this country. Tell the customer.
- **No answer:** read the bundled files in `references/countries/<code>/`, and tell the customer which version you used.

### verify_licence

Call it for every seller, before you send any answer. It works for a seller that the registry does not list. You do not check the insurer: the licensed seller answers for the insurers it places cover with.

- **Params:** `domain`, the domain of the seller's website, `country`, `subdivision` (required in the United States, and only there) and `line`. The registry reads the seller's `aip.json` and its licences itself.
- **Result:** a `VerifyLicenceResult` with `check_id`, the `params` of your call, the `subject` (with `domain_link` and `listed`), every register entry the registry read in `licences`, the `outcome`, `aip`, the seller's `aip.json` as the registry read it, and `checked_at`.
- **Do:** act on `outcome.verdict`:

| Verdict | Reasons | What you do |
|---|---|---|
| `licensed` | None | Go on with the `mcp_url` of `aip`, or the connector of your host in `aip.connectors`. Keep the whole result |
| `not_licensed` | `no_entry`, `licence_not_active`, `name_mismatch`, `subdivision_not_covered`, `line_not_covered` | Send no answers to this party. Tell the customer why, with `outcome.message` |
| `unknown` | `country_not_covered`, `subdivision_required`, `register_unavailable`, `subject_not_identified`, `domain_not_linked`, `aip_json_invalid` | Tell the customer that the licence could not be checked, and why. Send no answers. For `subdivision_required`, call again with the subdivision. For `aip_json_invalid`, the website has no valid `aip.json` about itself, or a copy of another seller's: never send it answers |

## Seller

The seller publishes its AIP document at `https://{domain}/.well-known/aip.json`, on its website, and has one tool, `get_quote`. Its MCP server declares AIP under `capabilities.extensions["org.agenticinsuranceprotocol/aip"]` in its MCP `server/discover` response. The value gives its version, and can give `website`, the domain whose `aip.json` names this server.

### aip.json

- **Where:** `https://{domain}/.well-known/aip.json`, on the domain of the seller's website.
- **Holds:** the `version`, the `seller` (its `legal_name`, `domain`, `roles` and `complaints_url`), the `licences`, the `lines` with the countries of each one, `mcp_url`, the address of its MCP server, and `connectors`, its app or connector in each host's directory.
- **Do:** you get it in `aip`, from `verify_licence`. The `licences` are what the seller claims, and the verdict is the check. Send the customer's answers only to `mcp_url`, or to the connector of your host in `connectors`. When the customer's line and country are not in `lines`, this seller cannot help: send it no answers.

### get_quote

- **Params:** `answers`, and `language`. Send `line` and `country` in `answers` from the first call, and `subdivision` in the United States: AIP fixes these three names. Also send the answers that the customer already gave. In the next calls, send all the answers again. When you read a value in a photo, a file or earlier messages, say it to the customer before you send it.

- **Result `needs_input`:** `answers_schema` is a JSON Schema. Each property is one question, and `required` lists the questions you must answer. `missing_fields` lists each question that is `missing`, `invalid` or `not_accepted`, with a `message`. When `line` or `country` is `not_accepted`, the seller does not sell that line there: try another seller. Ask only the other questions, in the order you choose, in plain words, from the `description` of the property when it has one. Check each value against its property (`enum`, `format`, `pattern`) before you send it. A question whose `description` says when to ask it, for example "Only for tenants", applies only then. `instructions`, when the result gives it, says how to ask the questions: follow it on the order and the wording only. Then call `get_quote` again with all the answers.
  - When the rules of the country forbid you to collect the value of a question, such as health data or an identity number, do not ask for it, even when the question asks for it. Tell the customer that they give it on the seller's page.
- **The confirmation:** when all the answers are in and valid, the seller does not price yet. On MCP 2026-07-28, its result is `input_required`, with a form-mode `elicitation/create`: a message that lists each answer in plain words, and one box, `answers_true`. Your host shows this form to the customer, and calls `get_quote` again with their response. You never answer it, and you never see it or the customer's choice. Tell the customer that a form will ask them to check their answers, and that the price comes after it.
  - When they decline it, the seller returns `answers_not_confirmed`. Ask which answer is wrong, correct it, and call `get_quote` again. The form comes back with the new answers.
  - When your host shows no form, the seller returns `confirmation_unavailable`, and gives no price. Tell the customer, and give them the seller's own site.
- **Result `complete`:** it comes only after the customer confirmed the answers, so it is the proof that they did. Show its offers side by side, as cards or a comparison table when your app can draw one. It gives `offers`, or `no_offer` with a `reason_code` and a `message`, and can give `demands_and_needs`, the seller's statement of the customer's needs. Show that statement next to the offers, as the seller's words. The common reasons for no offer are `outside_underwriting_scope`, `risk_not_accepted`, `age_not_accepted`, `breed_not_accepted` and `claims_history_not_accepted`. Give the customer the `message`.
- **Do:** show each `Offer` from its own fields only:
  - `product_name` and `tier_name`, and the insurer in `provider`;
  - `pricing.premium`: the amount, the `period`, and `taxes_included`;
  - `pricing.fees`, each with its amount and period;
  - `pricing.cover`: what is `included`, the `limits` and reimbursement rates, the `excess` and its `excess_basis`, the `main_exclusions`, and the `waiting_periods`, each with the cover it applies to. Never give the wait of one cover as the wait of the whole offer;
  - the options and their price;
  - `valid_until`;
  - the `documents` of the offer.

  Say that the price can change after the insurer's checks, and that the seller's site shows the firm price before the customer commits. Do not recommend an offer unless the country file allows it.

- **When the customer chooses an offer:** give them its `continue_url`. Check first that it is on the domain of the seller or of the insurer. On that page, they read the documents, see the firm price and the answers that they confirmed, give the values that stay off the chat, then sign and pay. Never open, fill in or submit that page for them. When they find a wrong answer there, correct it, call `get_quote` again, and give them the `continue_url` of an offer of the new quote. The customer confirms the answers again in the form.

## Errors of the seller

| Code | What you do |
|---|---|
| `invalid_params` | Read `fields`, fix the params, and send again |
| `rate_limited`, `unavailable` | Wait `retry_after_seconds` when the error gives it, then send the same call again |
| `not_licensed` | The seller holds no licence for this country, subdivision or line. Stop with this seller, and tell the customer |
| `answers_not_confirmed` | The customer declined the confirmation form. Ask which answer is wrong, correct it, and call `get_quote` again |
| `confirmation_unavailable` | Your host cannot show the confirmation form, so the seller gives no price. Tell the customer, and give them the seller's own site |
