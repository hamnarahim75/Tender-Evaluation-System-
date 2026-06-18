import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { generateToken, authMiddleware, requireAdmin, type AuthRequest } from "../lib/auth";
import { logAudit } from "../lib/audit";

const router: IRouter = Router();

// Public sign-up endpoint (creates viewer users)
router.post("/auth/signup", async (req, res): Promise<void> => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email, and password are required" });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "User with this email already exists" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name,
    email,
    passwordHash,
    role: "viewer",
    status: "active",
  }).returning();

  await logAudit({
    action: "User Sign Up",
    entityType: "user",
    entityId: user.id,
    userId: user.id.toString(),
    userEmail: user.email,
    details: `New user signed up from ${req.ip || "unknown"}`,
  });

  const token = generateToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const users = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (users.length === 0) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const user = users[0];
  if (user.status !== "active") {
    res.status(401).json({ error: "Account is inactive" });
    return;
  }

  // If no password hash (legacy user), reject
  if (!user.passwordHash) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  // Update last login
  await db.update(usersTable).set({ lastLogin: new Date() }).where(eq(usersTable.id, user.id));

  await logAudit({
    action: "User Login",
    entityType: "user",
    entityId: user.id,
    userId: user.id.toString(),
    userEmail: user.email,
    details: `Login from ${req.ip || "unknown"}`,
  });

  const token = generateToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  });
});

router.post("/auth/logout", authMiddleware, async (req: AuthRequest, res): Promise<void> => {
  await logAudit({
    action: "User Logout",
    entityType: "user",
    entityId: req.user!.id,
    userId: req.user!.id.toString(),
    userEmail: req.user!.email,
  });
  res.json({ message: "Logged out successfully" });
});

router.get("/auth/me", authMiddleware, (req: AuthRequest, res): void => {
  res.json({ user: req.user });
});

// Admin-only: create user with password
router.post("/auth/users", authMiddleware, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email, and password are required" });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "User with this email already exists" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name,
    email,
    passwordHash,
    role: role || "viewer",
  }).returning();

  await logAudit({
    action: "User Created",
    entityType: "user",
    entityId: user.id,
    userId: req.user!.id.toString(),
    userEmail: req.user!.email,
    details: `Created user ${email} with role ${role || "viewer"}`,
  });

  res.status(201).json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
  });
});

// Admin-only: reset user password
router.post("/auth/users/:id/reset-password", authMiddleware, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const userId = parseInt(req.params.id as string, 10);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }

  const { newPassword } = req.body;
  if (!newPassword) {
    res.status(400).json({ error: "New password is required" });
    return;
  }

  const users = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (users.length === 0) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.id, userId));

  await logAudit({
    action: "Password Reset",
    entityType: "user",
    entityId: userId,
    userId: req.user!.id.toString(),
    userEmail: req.user!.email,
    details: `Reset password for user ${users[0].email}`,
  });

  res.json({ message: "Password reset successfully" });
});

export default router;
