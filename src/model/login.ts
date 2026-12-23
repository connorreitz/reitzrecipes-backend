import { z } from "zod";

export const LOGIN_HANDLER_SCHEMA = z.object({
    username: z.string().min(1).max(50),
    password: z.string().min(1).max(50)
})

// Stored on each login record as `role`; anything other than "admin" (including no role) is a regular user
export type Role = 'admin' | 'user'

export function toRole(value: unknown): Role {
    return value === 'admin' ? 'admin' : 'user'
}
