import { describe, expect, it } from "vitest";
import { parseError } from "./http";

describe("parseError", () => {
  it("traduz ProblemDetail (RFC 7807) preservando code, campos e correlationId", async () => {
    const response = new Response(
      JSON.stringify({
        status: 400,
        title: "Bad Request",
        detail: "Um ou mais campos são inválidos",
        code: "VALIDATION_ERROR",
        correlationId: "abc-123-def",
        errors: [{ field: "faceValue", message: "deve ser maior que ou igual a 0.01" }],
      }),
      { status: 400, headers: { "Content-Type": "application/problem+json" } },
    );

    const error = await parseError(response);

    expect(error.status).toBe(400);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.message).toBe("Um ou mais campos são inválidos");
    expect(error.fieldErrors).toEqual([{ field: "faceValue", message: "deve ser maior que ou igual a 0.01" }]);
    expect(error.correlationId).toBe("abc-123-def");
  });

  it("corpo não-JSON mantém o status HTTP como código", async () => {
    const error = await parseError(new Response("Bad Gateway", { status: 502 }));
    expect(error.code).toBe("HTTP_502");
    expect(error.status).toBe(502);
  });
});
