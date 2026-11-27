import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("apiRequest", () => {
  it("sends JSON and includes the backend session cookie", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ success: true, user: { id: "123" } }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    ));
    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/api/auth/login", { method: "POST", body: { email: "person@example.com" } });

    expect(fetchMock.mock.calls[0][1].credentials).toBe("include");
    expect(fetchMock.mock.calls[0][1].headers.get("Content-Type")).toBe("application/json");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ email: "person@example.com" });
  });

  it("preserves API error messages for the form to display", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ success: false, message: "Invalid email or password" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    )));

    await expect(apiRequest("/api/auth/login")).rejects.toMatchObject({
      message: "Invalid email or password",
      status: 401,
    });
  });
});
