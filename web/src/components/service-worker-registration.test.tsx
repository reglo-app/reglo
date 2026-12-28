import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ServiceWorkerRegistration } from "./service-worker-registration";

const register = vi.fn();

beforeEach(() => {
    register.mockReset().mockResolvedValue({});
    Object.defineProperty(navigator, "serviceWorker", {
        configurable: true,
        value: { register },
    });
});

afterEach(() => {
    vi.unstubAllEnvs();
    Reflect.deleteProperty(navigator, "serviceWorker");
});

describe("ServiceWorkerRegistration", () => {
    it("registers the service worker in production", () => {
        vi.stubEnv("NODE_ENV", "production");
        render(<ServiceWorkerRegistration />);

        expect(register).toHaveBeenCalledWith("/sw.js", {
            scope: "/",
            updateViaCache: "none",
        });
    });

    it("does nothing in development", () => {
        vi.stubEnv("NODE_ENV", "development");
        render(<ServiceWorkerRegistration />);

        expect(register).not.toHaveBeenCalled();
    });

    it("does nothing in a browser without service workers", () => {
        vi.stubEnv("NODE_ENV", "production");
        Reflect.deleteProperty(navigator, "serviceWorker");

        expect(() => render(<ServiceWorkerRegistration />)).not.toThrow();
    });

    it("ignores a refused registration", async () => {
        vi.stubEnv("NODE_ENV", "production");
        register.mockRejectedValue(new Error("refused"));
        render(<ServiceWorkerRegistration />);

        // An unhandled rejection would make the test run fail.
        await Promise.resolve();
        expect(register).toHaveBeenCalledOnce();
    });
});
