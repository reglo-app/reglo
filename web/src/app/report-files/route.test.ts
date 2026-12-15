import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "./[token]/route";

const TOKEN = "0123456789abcdef0123456789abcdef";

function post(token = TOKEN, length = "100") {
    const request = new Request(`http://localhost/report-files/${token}`, {
        method: "POST",
        headers: {
            "Content-Type": "multipart/form-data; boundary=x",
            "Content-Length": length,
            Cookie: "reglo_session=secret",
        },
        body: "--x--",
    });
    return POST(request, { params: Promise.resolve({ token }) });
}

describe("POST /report-files/[token]", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("passes the form on without any session", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(Response.json({}, { status: 201 }));
        vi.stubGlobal("fetch", fetchMock);

        expect((await post()).status).toBe(201);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toContain(`/api/public/reporting-places/${TOKEN}/reports`);
        expect(JSON.stringify(init.headers)).not.toMatch(/secret|Bearer/);
    });

    it("refuses a malformed token and a photo too large without calling the API", async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);

        expect((await post("../../admin")).status).toBe(400);
        expect((await post(TOKEN, String(12 * 1024 * 1024))).status).toBe(422);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("never shows a technical detail of the API", async () => {
        vi.stubGlobal(
            "fetch",
            vi
                .fn()
                .mockResolvedValue(
                    Response.json({ detail: "SQLSTATE" }, { status: 500 }),
                ),
        );

        const response = await post();
        expect(response.status).toBe(503);
        expect(await response.text()).not.toContain("SQLSTATE");
    });
});
