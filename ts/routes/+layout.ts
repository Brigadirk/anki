// Copyright: Ankitects Pty Ltd and contributors
// License: GNU AGPL, version 3 or later; http://www.gnu.org/licenses/agpl.html

import { setupGlobalI18n } from "@tslib/i18n";
import { checkNightMode } from "@tslib/nightmode";

import { base } from "$app/paths";

import type { LayoutLoad } from "./$types";

export const ssr = false;
export const prerender = false;

// Omnilord: under a base path the backend's methods are there too.
if (base) {
    (globalThis as { ankiApiBase?: string }).ankiApiBase = `${base}/_anki/`;
}

export const load: LayoutLoad = async () => {
    checkNightMode();
    await setupGlobalI18n();
};
