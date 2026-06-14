import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { userId } = await params;

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        verified: true,
        demoBalance: true,
        createdAt: true,
        positions: {
          orderBy: { createdAt: "desc" },
        },
        trades: {
          orderBy: { closedAt: "desc" },
          take: 20,
        },
        _count: {
          select: { positions: true, trades: true },
        },
      },
    });

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json({ user });
  } catch (error: any) {
    console.error("Admin User Detail Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
