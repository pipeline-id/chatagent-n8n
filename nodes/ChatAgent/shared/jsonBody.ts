/**
 * `routing.send.value` for `type: 'json'` body fields. chatagent-api validates
 * customFields/metadata as objects (`z.record`), so a JSON string from the
 * editor is parsed first; an already-parsed object passes through.
 */
export const JSON_BODY_VALUE =
	'={{ typeof $value === "string" ? JSON.parse($value || "{}") : $value }}';
