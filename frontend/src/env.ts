import { defineEnvVars } from '@sveltejs/kit/env';

// @migration-task Review dynamic environment variables. They accept missing values (`undefined`), add stricter validation where a value is required.
export const variables = defineEnvVars({
	PUBLIC_MODE: { public: true, schema: (input) => input },
	TBA_API_KEY: { schema: (input) => input },
	PUBLIC_PASSKEY_NO_VERIFICATION_MINUTES: { public: true, schema: (input) => input },
	PUBLIC_EMAIL_ENABLED: { public: true, schema: (input) => input },
	PUBLIC_FAST_API_URL: { public: true, schema: (input) => input }
});
