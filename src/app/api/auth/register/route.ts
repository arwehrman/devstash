import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { GENERIC_ERROR } from "@/lib/action-result";
import { sendVerificationEmail } from "@/lib/email";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { REGISTER_SCHEMA } from "@/lib/validations/auth";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import {
  createVerificationToken,
  getVerifyUrl,
  hasPendingVerification,
  isEmailVerificationEnabled,
} from "@/lib/verification-tokens";

const EMAIL_TAKEN = "An account with this email already exists";
const VERIFICATION_PENDING =
  "We already sent a verification link to this email. Check your inbox, or try again after it expires.";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, data: null, error }, { status });
}

export async function POST(request: Request) {
  const rateLimit = await checkRateLimit("register", getClientIp(request.headers));
  if (!rateLimit.success) return rateLimitResponse(rateLimit.reset);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON body", 400);
  }

  const parsed = REGISTER_SCHEMA.safeParse(body);
  if (!parsed.success) return errorResponse(getFirstIssueMessage(parsed.error), 400);

  const { name, email, password } = parsed.data;
  const verificationEnabled = isEmailVerificationEnabled();

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, password: true, emailVerified: true },
    });
    if (existing) {
      // A never-verified email/password account can't be signed in to, so registering
      // again replaces it once its link has expired or been used. While a link is still
      // pending, replacing it would let someone else take over the sign-up. With
      // verification off, unverified accounts can sign in, so they're never replaced.
      const unverified = existing.password && !existing.emailVerified;
      if (!unverified || !verificationEnabled) return errorResponse(EMAIL_TAKEN, 409);
      if (await hasPendingVerification(email)) return errorResponse(VERIFICATION_PENDING, 409);
      await prisma.$transaction([
        prisma.verificationToken.deleteMany({ where: { identifier: email } }),
        prisma.user.delete({ where: { id: existing.id } }),
      ]);
    }

    // With verification off, mark the account verified so turning it back on won't lock it out.
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: await hashPassword(password),
        emailVerified: verificationEnabled ? null : new Date(),
      },
      select: { id: true, name: true, email: true },
    });

    if (!verificationEnabled) {
      return NextResponse.json({ success: true, data: user, error: null }, { status: 201 });
    }

    try {
      const token = await createVerificationToken(user.email);
      await sendVerificationEmail(user.email, getVerifyUrl(token));
    } catch (error) {
      // Without the email the account can't be verified, so remove it and let them retry.
      console.error("Verification email failed:", error);
      await prisma.user.delete({ where: { id: user.id } });
      await prisma.verificationToken.deleteMany({ where: { identifier: user.email } });
      return errorResponse("We couldn't send the verification email. Please try again.", 500);
    }

    return NextResponse.json({ success: true, data: user, error: null }, { status: 201 });
  } catch (error) {
    // A concurrent request created the same email between the check and the insert.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return errorResponse(EMAIL_TAKEN, 409);
    }
    console.error("Registration failed:", error);
    return errorResponse(GENERIC_ERROR, 500);
  }
}
