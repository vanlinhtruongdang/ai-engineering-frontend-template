import { z } from "zod";

/**
 * Matches FastAPI template's RFC 9457 ProblemDetails schema (app/schemas/problem.py).
 */
export const ProblemDetailsSchema = z.object({
  type: z.string().default("about:blank"),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().nullable().optional(),
  request_id: z.string().optional(),
  errors: z.unknown().optional(),
});

export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;

export class ApiProblemError extends Error {
  readonly problem: ProblemDetails;
  readonly requestId: string | undefined;

  constructor(problem: ProblemDetails, fallbackRequestId?: string) {
    super(problem.detail ?? problem.title);
    this.name = "ApiProblemError";
    this.problem = problem;
    this.requestId = problem.request_id ?? fallbackRequestId;
  }

  get status(): number {
    return this.problem.status;
  }
}

export async function parseApiError(
  response: Response,
  fallbackRequestId?: string,
  requestIdHeader = "X-Request-ID",
): Promise<ApiProblemError> {
  const headerRequestId = response.headers.get(requestIdHeader) ?? fallbackRequestId;
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("json")) {
    try {
      const payload: unknown = await response.json();
      const parsed = ProblemDetailsSchema.safeParse(payload);
      if (parsed.success) {
        return new ApiProblemError(parsed.data, headerRequestId);
      }
    } catch {
      // Fall through to generic HTTP problem when body is malformed JSON.
    }
  }

  return new ApiProblemError(
    {
      type: "about:blank",
      title: response.statusText || "Request Failed",
      status: response.status,
      detail: `HTTP ${response.status} while requesting ${response.url || "API"}.`,
      request_id: headerRequestId,
    },
    headerRequestId,
  );
}
