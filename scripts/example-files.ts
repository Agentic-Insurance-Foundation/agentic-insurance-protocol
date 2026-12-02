import { join } from "node:path";
import type {
  AipDocument,
  AnswersConfirmation,
  GetQuoteParams,
  GetQuoteResult,
} from "@spec/schema";
import type {
  GetCountryRulesParams,
  GetCountryRulesResult,
  VerifyLicenceParams,
  VerifyLicenceResult,
} from "@spec/registry";

export const EXAMPLES_DIR = join(import.meta.dir, "..", "spec", "examples");

/** Each example file, by name, with the schema type it must match. */
export interface Examples {
  "insurance-00-aip": AipDocument;
  "insurance-04-get_quote.params.first": GetQuoteParams;
  "insurance-05-get_quote.result.needs_input": GetQuoteResult;
  "insurance-06-get_quote.params.complete": GetQuoteParams;
  "insurance-06-get_quote.confirmation": AnswersConfirmation;
  "insurance-07-get_quote.result.offers": GetQuoteResult;
  "insurance-08-get_quote.result.no_offer": GetQuoteResult;
  "insurance-09-get_quote.result.country_not_accepted": GetQuoteResult;
  "registry-01-get_country_rules.params": GetCountryRulesParams;
  "registry-02-get_country_rules.result": GetCountryRulesResult;
  "registry-05-verify_licence.params.licensed": VerifyLicenceParams;
  "registry-06-verify_licence.result.licensed": VerifyLicenceResult;
  "registry-07-verify_licence.params.no_licence": VerifyLicenceParams;
  "registry-08-verify_licence.result.no_licence": VerifyLicenceResult;
  "registry-09-verify_licence.params.lapsed": VerifyLicenceParams;
  "registry-10-verify_licence.result.lapsed": VerifyLicenceResult;
  "registry-11-verify_licence.params.copied": VerifyLicenceParams;
  "registry-12-verify_licence.result.copied": VerifyLicenceResult;
  "registry-15-verify_licence.params.whole_copy": VerifyLicenceParams;
  "registry-16-verify_licence.result.whole_copy": VerifyLicenceResult;
  "registry-13-get_country_rules.params.state_line": GetCountryRulesParams;
  "registry-14-get_country_rules.result.state_line": GetCountryRulesResult;
}

export type ExampleName = keyof Examples;

/** The `schema.json` definition that each example file must match. */
export const EXAMPLE_DEFINITIONS: { [K in ExampleName]: string } = {
  "insurance-00-aip": "AipDocument",
  "insurance-04-get_quote.params.first": "GetQuoteParams",
  "insurance-05-get_quote.result.needs_input": "GetQuoteResult",
  "insurance-06-get_quote.params.complete": "GetQuoteParams",
  "insurance-06-get_quote.confirmation": "AnswersConfirmation",
  "insurance-07-get_quote.result.offers": "GetQuoteResult",
  "insurance-08-get_quote.result.no_offer": "GetQuoteResult",
  "insurance-09-get_quote.result.country_not_accepted": "GetQuoteResult",
  "registry-01-get_country_rules.params": "GetCountryRulesParams",
  "registry-02-get_country_rules.result": "GetCountryRulesResult",
  "registry-05-verify_licence.params.licensed": "VerifyLicenceParams",
  "registry-06-verify_licence.result.licensed": "VerifyLicenceResult",
  "registry-07-verify_licence.params.no_licence": "VerifyLicenceParams",
  "registry-08-verify_licence.result.no_licence": "VerifyLicenceResult",
  "registry-09-verify_licence.params.lapsed": "VerifyLicenceParams",
  "registry-10-verify_licence.result.lapsed": "VerifyLicenceResult",
  "registry-11-verify_licence.params.copied": "VerifyLicenceParams",
  "registry-12-verify_licence.result.copied": "VerifyLicenceResult",
  "registry-15-verify_licence.params.whole_copy": "VerifyLicenceParams",
  "registry-16-verify_licence.result.whole_copy": "VerifyLicenceResult",
  "registry-13-get_country_rules.params.state_line": "GetCountryRulesParams",
  "registry-14-get_country_rules.result.state_line": "GetCountryRulesResult",
};

export function examplePath(name: ExampleName): string {
  return join(EXAMPLES_DIR, `${name}.json`);
}

/** Reads an example file. The caller validates it against `schema.json` before it relies on the type. */
export async function readExample<K extends ExampleName>(name: K): Promise<Examples[K]> {
  return (await Bun.file(examplePath(name)).json()) as Examples[K];
}
