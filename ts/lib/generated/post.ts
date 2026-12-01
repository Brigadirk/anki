// Copyright: Ankitects Pty Ltd and contributors
// License: GNU AGPL, version 3 or later; http://www.gnu.org/licenses/agpl.html

export interface PostProtoOptions {
    /** True by default. Shows a dialog with the error message, then rethrows. */
    alertOnError?: boolean;
    /** If this is set, the request can be canceled by calling abort() on the corresponding AbortController. */
    signal?: AbortSignal;
}

export async function postProto<T>(
    method: string,
    input: { toBinary(): Uint8Array; getType(): { typeName: string } },
    outputType: { fromBinary(arr: Uint8Array): T },
    options: PostProtoOptions = {},
    opChangesType = 0,
): Promise<T> {
    const { alertOnError = true, signal = undefined } = options;
    try {
        const inputBytes = input.toBinary();
        const path = `${apiBase()}${method}`;
        const outputBytes = await postProtoInner(path, inputBytes, opChangesType, signal);
        tellHost(method);
        return outputType.fromBinary(outputBytes);
    } catch (err) {
        if (
            alertOnError && !(err instanceof Error && (err.message === "500: Interrupted" || err.name === "AbortError"))
        ) {
            alert(err);
        }
        throw err;
    }
}

// Omnilord: where the backend's methods are. Anki serves them at /_anki/; a page served under another path (see
// paths.base in svelte.config.js) sets globalThis.ankiApiBase to its own.
function apiBase(): string {
    return (globalThis as { ankiApiBase?: string }).ankiApiBase ?? "/_anki/";
}

// Omnilord: methods that mean "this page is done" in the desktop app, where Qt closes the window. A page in a frame
// tells the app around it instead.
const HOST_METHODS = new Set([
    "deckOptionsRequireClose",
    "importDone",
    "importDialogRequireClose",
    "searchInBrowser",
    "changeNotetype",
]);

function tellHost(method: string): void {
    if (HOST_METHODS.has(method) && typeof window !== "undefined" && window.parent !== window) {
        window.parent.postMessage({ type: "anki-host", method }, location.origin);
    }
}

async function postProtoInner(
    url: string,
    body: Uint8Array,
    opChangesType: number,
    signal?: AbortSignal,
): Promise<Uint8Array> {
    const result = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/binary", "Anki-Op-Changes": opChangesType.toString() },
        body,
        signal,
    });
    if (!result.ok) {
        let msg = "something went wrong";
        try {
            msg = await result.text();
        } catch {
            // ignore
        }
        throw new Error(process.env.NODE_ENV === "production" ? `${msg}` : `${result.status}: ${msg}`);
    }
    const blob = await result.blob();
    const respBuf = await new Response(blob).arrayBuffer();
    return new Uint8Array(respBuf);
}
