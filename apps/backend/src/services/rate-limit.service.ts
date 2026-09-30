import { createRedisConnection } from "../config/redis.js";

const redis = createRedisConnection();
const rateScript = `local senderCurrent=tonumber(redis.call('GET', KEYS[1]) or '0'); local campaignCurrent=tonumber(redis.call('GET', KEYS[2]) or '0'); if senderCurrent >= tonumber(ARGV[1]) or campaignCurrent >= tonumber(ARGV[2]) then return {0, redis.call('PTTL', KEYS[1]), redis.call('PTTL', KEYS[2])} end; local senderNext=redis.call('INCR', KEYS[1]); if senderNext == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[3]) end; local campaignNext=redis.call('INCR', KEYS[2]); if campaignNext == 1 then redis.call('PEXPIRE', KEYS[2], ARGV[3]) end; return {1, redis.call('PTTL', KEYS[1]), redis.call('PTTL', KEYS[2])}`;
const delayScript = `if redis.call('SET', KEYS[1], '1', 'NX', 'PX', ARGV[1]) then return 1 else return 0 end`;
export const hourWindow = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours()));
export const nextWindow = (now = new Date()) => new Date(hourWindow(now).getTime() + 3600000);
export const reserveHourlySlot = async (senderId: string, senderLimit: number, campaignId: string, campaignLimit: number, now = new Date()) => {
  const start = hourWindow(now); const suffix = start.toISOString(); const ttl = Math.max(1000, nextWindow(now).getTime() - now.getTime());
  const [allowed, senderRemainingMs, campaignRemainingMs] = await redis.eval(rateScript, 2, `sender:${senderId}:hour:${suffix}`, `campaign:${campaignId}:hour:${suffix}`, senderLimit, campaignLimit, ttl) as [number, number, number];
  return { allowed: allowed === 1, nextAvailableAt: new Date(now.getTime() + Math.max(senderRemainingMs, campaignRemainingMs, ttl)) };
};
export const reserveSenderDelay = async (senderId: string, delayMs: number) => delayMs === 0 || (await redis.eval(delayScript, 1, `sender:${senderId}:send-lock`, delayMs)) === 1;
export const senderUsage = async (senderId: string, now = new Date()) => Number(await redis.get(`sender:${senderId}:hour:${hourWindow(now).toISOString()}`) ?? 0);
