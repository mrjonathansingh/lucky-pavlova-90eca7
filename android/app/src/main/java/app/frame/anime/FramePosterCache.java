package app.frame.anime;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * FRAME 119 poster foundation.
 * Save image bytes in app-private files, not the disposable WebView HTTP cache.
 * Subsequent views and app launches serve saved images immediately, even offline.
 * Only public anime artwork is cached; user library data stays in WebView storage.
 */
final class FramePosterCache {
    private static final int MAX_SINGLE_BYTES = 3 * 1024 * 1024;
    private static final long MAX_CACHE_BYTES = 90L * 1024 * 1024;
    private final File directory;
    private final java.util.concurrent.ConcurrentHashMap<String,Object> posterLocks = new java.util.concurrent.ConcurrentHashMap<>();

    FramePosterCache(Context context) {
        directory = new File(context.getFilesDir(), "frame-posters-v1");
        if (!directory.exists()) directory.mkdirs();
    }

    private static boolean allowed(Uri url) {
        if (url == null || !"https".equalsIgnoreCase(url.getScheme())) return false;
        String host = url.getHost();
        if (host == null) return false;
        host = host.toLowerCase(Locale.ROOT);
        // CDN image hosts, never API endpoints or private/authenticated URLs.
        return host.equals("cdn.myanimelist.net") ||
               host.equals("s4.anilist.co") ||
               host.equals("img.anili.st") ||
               host.equals("media.kitsu.app") ||
               host.equals("images.weserv.nl") ||
               host.equals("cdn.anilist.co") ||
               host.equals("image.tmdb.org") ||
               host.equals("i.imgur.com") ||
               host.equals("media.kitsu.io") ||
               host.endsWith(".myanimelist.net") ||
               host.endsWith(".anilist.co");
    }

    private static String hash(String url) {
        try {
            byte[] raw = MessageDigest.getInstance("SHA-256").digest(
                url.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder b = new StringBuilder();
            for (byte value : raw) b.append(String.format(Locale.ROOT, "%02x", value & 0xff));
            return b.toString();
        } catch (Exception ignored) {
            return Integer.toHexString(url.hashCode());
        }
    }

    private static String mime(String path, String responseType) {
        if (responseType != null) {
            String type = responseType.split(";")[0].trim().toLowerCase(Locale.ROOT);
            if (type.equals("image/webp") || type.equals("image/jpeg") ||
                type.equals("image/png") || type.equals("image/gif") ||
                type.equals("image/avif")) return type;
        }
        String low = path.toLowerCase(Locale.ROOT);
        if (low.contains(".webp")) return "image/webp";
        if (low.contains(".png")) return "image/png";
        if (low.contains(".gif")) return "image/gif";
        if (low.contains(".avif")) return "image/avif";
        return "image/jpeg";
    }

    private WebResourceResponse serve(File file, String contentType) throws IOException {
        file.setLastModified(System.currentTimeMillis());
        Map<String,String> headers = new HashMap<>();
        headers.put("Cache-Control", "public, max-age=31536000");
        headers.put("Access-Control-Allow-Origin", "*");
        return new WebResourceResponse(contentType, null, 200, "OK",
            headers, new FileInputStream(file));
    }

    WebResourceResponse intercept(Uri uri) {
        if (!allowed(uri)) return null;
        String url = uri.toString();
        String name = hash(url);
        // Deduplicate simultaneous identical poster requests. The original
        // implementation fetched the same URL repeatedly during prewarm.
        Object lock = posterLocks.computeIfAbsent(name, key -> new Object());
        synchronized (lock) {
            try { return interceptLocked(url, name); }
            finally { posterLocks.remove(name, lock); }
        }
    }

    private WebResourceResponse interceptLocked(String url, String name) {
        File target = new File(directory, name + ".img");
        File typeFile = new File(directory, name + ".mime");
        try {
            if (target.isFile() && target.length() > 0) {
                String kind = mime(url, typeFile.isFile() ? readMime(typeFile) : null);
                return serve(target, kind);
            }
        } catch (Exception ignored) {}
        // One-time fetch. First visit needs a connection; future visits are local.
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection)new URL(url).openConnection();
            connection.setConnectTimeout(5500);
            connection.setReadTimeout(7500);
            // Never follow CDN redirects into untrusted/private network hosts.
            // If the CDN redirects, WebView can decide how to handle the URL.
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("User-Agent", "FRAME-Android/119");
            if (connection.getResponseCode() != 200) return null;
            String contentType = connection.getContentType();
            if (contentType == null || !contentType.toLowerCase(Locale.ROOT).startsWith("image/"))
                return null;
            ByteArrayOutputStream buffer = new ByteArrayOutputStream(64000);
            byte[] chunk = new byte[8192];
            int bytes;
            try (InputStream source = connection.getInputStream()) {
                while ((bytes = source.read(chunk)) != -1) {
                    if (buffer.size() + bytes > MAX_SINGLE_BYTES) return null;
                    buffer.write(chunk, 0, bytes);
                }
            }
            byte[] content = buffer.toByteArray();
            if (content.length < 128) return null;
            String actualMime = mime(url, contentType);
            synchronized (this) {
                if (!target.exists()) {
                    File temp = new File(directory, name + ".tmp");
                    try (FileOutputStream out = new FileOutputStream(temp)) {
                        out.write(content);
                        out.flush();
                    }
                    if (!temp.renameTo(target)) temp.delete();
                    try (FileOutputStream out = new FileOutputStream(typeFile)) {
                        out.write(actualMime.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                    }
                    prune();
                }
            }
            if (target.exists()) return serve(target, actualMime);
            return new WebResourceResponse(actualMime, null,
                new ByteArrayInputStream(content));
        } catch (Exception ignored) {
            return null; // Let WebView try the original URL when the native request fails.
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private String readMime(File file) {
        try (FileInputStream in = new FileInputStream(file)) {
            byte[] bytes = new byte[60];
            int n = in.read(bytes);
            return n > 0 ? new String(bytes, 0, n,
                java.nio.charset.StandardCharsets.UTF_8) : null;
        } catch (Exception ignored) { return null; }
    }

    private void prune() {
        File[] files = directory.listFiles((dir, name) -> name.endsWith(".img"));
        if (files == null) return;
        long total = 0;
        for (File file : files) total += file.length();
        if (total <= MAX_CACHE_BYTES) return;
        java.util.Arrays.sort(files, (a, b) -> Long.compare(a.lastModified(), b.lastModified()));
        for (File file : files) {
            if (total <= MAX_CACHE_BYTES * .85) break;
            long length = file.length();
            if (file.delete()) {
                total -= length;
                new File(directory, file.getName().replace(".img", ".mime")).delete();
            }
        }
    }
}
