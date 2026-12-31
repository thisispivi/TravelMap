import { describe, expect, it } from "vitest";

import { youtubeId } from "./youtubeId";

describe("youtubeId", () => {
  it.each([
    "dQw4w9WgXcQ",
    " dQw4w9WgXcQ ",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3",
    "https://www.youtube.com/watch?list=x&v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ?si=abc",
    "https://youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube.com/live/dQw4w9WgXcQ",
    "https:/www.youtube.com/embed/dQw4w9WgXcQ",
    "youtube.com/embed/dQw4w9WgXcQ?si=abc",
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  ])("reads the id from %s", (value) => {
    expect(youtubeId(value)).toBe("dQw4w9WgXcQ");
  });

  it.each([
    undefined,
    "",
    "/Travels/Italy/a.webp",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQtoolong",
  ])("rejects %s", (value) => {
    expect(youtubeId(value)).toBeNull();
  });
});
