// Собирает lumo.apk из APK TikTok и добавки. Всё происходит в браузере, файл никуда не уходит. GPL-3.0.
async function inflate(blob) {
  return new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
}
async function fingerprint(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((v) => v.toString(16).padStart(2, "0")).join("");
}
function patch(old, delta, length) {
  const head = new DataView(delta.buffer, delta.byteOffset, 12), out = new Uint8Array(length);
  const commands = head.getUint32(0, true), stop = 12 + commands;
  let at = 12, diff = stop, extra = diff + head.getUint32(4, true), pos = 0, to = 0;
  const number = () => {
    let value = 0, scale = 1, byte;
    do { byte = delta[at++]; value += (byte & 127) * scale; scale *= 128; } while (byte > 127);
    return value % 2 ? -(value + 1) / 2 : value / 2;
  };
  while (at < stop) {
    const add = number(), insert = number(), jump = number();
    for (let i = 0; i < add; i++) out[to++] = old[pos++] + delta[diff++];
    out.set(delta.subarray(extra, extra + insert), to);
    to += insert;
    extra += insert;
    pos += jump;
  }
  if (to !== length) throw new Error("broken");
  return out;
}

/** file — APK TikTok, pack — добавка (Blob), say(0..1) — ход работы. Вернёт Blob или бросит Error с кодом. */
async function makeLumo(file, recipe, pack, say) {
  const { size, at, length, sha } = recipe.source;
  if (file.size !== size || (await fingerprint(await file.slice(at, at + length).arrayBuffer())) !== sha) throw new Error("wrong-file");
  const parts = [], total = recipe.parts.filter((one) => one[0] === 3).reduce((sum, one) => sum + one[3], 0);
  let ready = 0;
  for (const [kind, ...rest] of recipe.parts) {
    if (kind === 0) parts.push(file.slice(rest[0], rest[0] + rest[1]));
    else if (kind === 1) parts.push(new Uint8Array(rest[0]));
    else {
      const [from, packed, plain, check, where, long, squeezed] = rest;
      let bytes = await inflate(pack.slice(from, from + packed));
      if (kind === 3) {
        const old = file.slice(where, where + long);
        bytes = patch(squeezed ? await inflate(old) : new Uint8Array(await old.arrayBuffer()), bytes, plain);
        ready += plain;
      }
      if ((await fingerprint(bytes)) !== check) throw new Error("broken");
      parts.push(new Blob([bytes]));   // сразу отдаём браузеру: он держит такие куски на диске
      say(ready / total);
    }
  }
  const apk = new Blob(parts, { type: "application/vnd.android.package-archive" });
  if (apk.size !== recipe.size) throw new Error("broken");
  return apk;
}
