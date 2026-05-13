import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { awardPoints } from "@/lib/points";
import { WELCOME_POINTS } from "@/lib/points-economy";
import { displayNameFromEmail } from "@/lib/display-name";

const schema = z.object({
  name: z.string().max(60).optional(),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return NextResponse.json({ success: false, error: "Email already in use" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const trimmed = (data.name ?? "").trim();
    const name = trimmed.length >= 2 ? trimmed : displayNameFromEmail(data.email);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        name,
        passwordHash,
        emailVerified: true,
        pointsBalance: 0,
      },
    });

    await awardPoints(user.id, WELCOME_POINTS, "WELCOME_BONUS", "Welcome to KlariSpeak!");

    return NextResponse.json(
      {
        success: true,
        data: { id: user.id, email: user.email, name: user.name },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: error.errors[0].message }, { status: 400 });
    }
    console.error("Register error:", error);
    return NextResponse.json({ success: false, error: "Registration failed" }, { status: 500 });
  }
}
