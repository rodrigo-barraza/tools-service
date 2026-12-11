import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { createTestApp } from "./testApp.ts";
import discordRoutes from "../src/routes/DiscordRoutes.ts";
import { clearVisibleChannelsCache } from "../src/services/DiscordScopeService.ts";
import {
  CHANNEL,
  DISCORD_HEADERS,
  GUILD,
  HIDDEN_CHANNEL,
  HIDDEN_CHANNEL_ERROR,
  OUTSIDE_CONVERSATION_ERROR,
  USER,
  VISIBLE_CHANNEL,
  luposBotCalls,
  luposBotFetch,
  luposBotReplies,
  replyVisibleChannels,
} from "./discordTestHarness.ts";

// catch_up_discord_channel — "what did I miss?": only in a Discord
// conversation, only a channel the requester can see, the
// conversation's by default; lupos-bot reads it live.

const app = createTestApp("/discord", discordRoutes);
const RECAP = { channel: { id: CHANNEL, name: "politics" }, count: 0, messages: [] };

beforeEach(() => {
  luposBotReplies.clear();
  luposBotFetch.mockClear();
  clearVisibleChannelsCache();
  vi.stubGlobal("fetch", luposBotFetch);
  replyVisibleChannels([CHANNEL, VISIBLE_CHANNEL]);
  luposBotReplies.set("GET /guild/channel-recap", { body: RECAP });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("catch_up_discord_channel", () => {
  it("catches up on the conversation's channel by default", async () => {
    const res = await request(app)
      .get("/discord/guild/channel-recap")
      .set(DISCORD_HEADERS);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(RECAP);
    expect(luposBotCalls("/guild/channel-recap")[0].query).toEqual({
      guildId: GUILD,
      channelId: CHANNEL,
      scopeGuildId: GUILD,
      requesterUserId: USER,
    });
  });

  it("names another channel the requester can see, with hours", async () => {
    const res = await request(app)
      .get(`/discord/guild/channel-recap?channelId=${VISIBLE_CHANNEL}&hours=3`)
      .set(DISCORD_HEADERS);
    expect(res.status).toBe(200);
    expect(luposBotCalls("/guild/channel-recap")[0].query).toMatchObject({
      channelId: VISIBLE_CHANNEL,
      hours: "3",
    });
  });

  it("refuses a channel the requester can't see, without reading it", async () => {
    const res = await request(app)
      .get(`/discord/guild/channel-recap?channelId=${HIDDEN_CHANNEL}`)
      .set(DISCORD_HEADERS);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe(HIDDEN_CHANNEL_ERROR);
    expect(luposBotCalls("/guild/channel-recap")).toHaveLength(0);
  });

  it("refuses outside a Discord conversation", async () => {
    const res = await request(app).get("/discord/guild/channel-recap");
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: OUTSIDE_CONVERSATION_ERROR });
    expect(luposBotFetch).not.toHaveBeenCalled();
  });
});
