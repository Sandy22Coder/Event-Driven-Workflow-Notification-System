import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/app-error.js";

export type CreateSenderInput = {
  name: string;
  email: string;
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpPassword: string;
  hourlyLimit: number;
};

const senderResponse = { id: true, name: true, email: true, smtpHost: true, smtpPort: true, smtpUsername: true, hourlyLimit: true, isActive: true, createdAt: true, updatedAt: true } as const;

export const createSender = async (userId: string, input: CreateSenderInput) => {
  try {
    return await prisma.sender.create({ data: { userId, ...input }, select: senderResponse });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "CONFLICT", "A sender with this email already exists.");
    }
    throw error;
  }
};
