package app.frame.anime;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.view.View;

/** Lightweight animated original Shadow Monarch-style startup artwork. */
public final class FrameSplashView extends View {
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final long started = android.os.SystemClock.uptimeMillis();

    public FrameSplashView(Context context) {
        super(context);
        // Use GPU acceleration; software rasterization competes with WebView startup.
    }

    @Override protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float w = getWidth(), h = getHeight();
        if (w <= 0 || h <= 0) return;
        float t = (android.os.SystemClock.uptimeMillis() - started) / 1000f;
        canvas.drawColor(Color.rgb(7, 6, 17));
        p.setShader(new LinearGradient(0, 0, w, h,
            new int[]{Color.rgb(21, 11, 47), Color.rgb(9, 11, 29), Color.rgb(2, 13, 23)},
            null, Shader.TileMode.CLAMP));
        canvas.drawRect(0, 0, w, h, p); p.setShader(null);

        float cx = w / 2f, cy = h * 0.39f, unit = Math.min(w, h) * 0.24f;
        // Moving spectral mist and original floating particles.
        for (int i = 0; i < 36; i++) {
            float seed = i * 17.731f;
            float x = (float)((Math.sin(seed * 1.73 + t * (0.12 + i % 5 * 0.023)) * 0.5 + 0.5) * w);
            float y = (float)((seed * 71.3 - t * (21 + i % 7 * 3)) % (h + 70));
            if (y < 0) y += h + 70;
            p.setColor(Color.argb(35 + (i % 4) * 12, 138, 89 + (i % 3) * 14, 246));
            p.setStyle(Paint.Style.FILL);
            canvas.drawCircle(x, y, (i % 3 + 1) * w / 500f, p);
        }
        float pulse = 0.5f + 0.5f * (float)Math.sin(t * 2.7);
        for (int i = 4; i >= 1; i--) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(Math.max(1f, w / 270f));
            p.setColor(Color.argb((int)(17 + pulse * 12), 128, 63, 229));
            canvas.drawCircle(cx, cy, unit * (1f + i * .22f + .03f * pulse), p);
        }
        p.setStrokeWidth(Math.max(2f, w / 180f));
        p.setColor(Color.argb(190, 158, 92, 246));
        canvas.save();
        canvas.rotate(t * 11f, cx, cy);
        p.setStyle(Paint.Style.STROKE);
        canvas.drawArc(cx-unit*1.35f, cy-unit*1.35f, cx+unit*1.35f, cy+unit*1.35f,
            15, 125, false, p);
        canvas.drawArc(cx-unit*1.35f, cy-unit*1.35f, cx+unit*1.35f, cy+unit*1.35f,
            195, 125, false, p);
        canvas.restore();

        // Original angular emblem: a crown formed from a cut-crystal diamond.
        Path crest = new Path();
        crest.moveTo(cx, cy-unit*1.05f);
        crest.lineTo(cx+unit*.73f, cy-unit*.24f);
        crest.lineTo(cx+unit*.46f, cy+unit*.62f);
        crest.lineTo(cx, cy+unit*1.01f);
        crest.lineTo(cx-unit*.46f, cy+unit*.62f);
        crest.lineTo(cx-unit*.73f, cy-unit*.24f);
        crest.close();
        p.setStyle(Paint.Style.FILL);
        p.setShader(new LinearGradient(cx, cy-unit, cx, cy+unit,
            Color.rgb(116, 64, 197), Color.rgb(29, 17, 64), Shader.TileMode.CLAMP));
        canvas.drawPath(crest, p); p.setShader(null);
        p.setColor(Color.rgb(187, 133, 255));
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(2f, w/150f));
        canvas.drawPath(crest, p);
        Path blades = new Path();
        blades.moveTo(cx-unit*.53f,cy-unit*.20f);
        blades.lineTo(cx-unit*.27f,cy+unit*.22f);
        blades.lineTo(cx,cy-unit*.40f);
        blades.lineTo(cx+unit*.27f,cy+unit*.22f);
        blades.lineTo(cx+unit*.53f,cy-unit*.20f);
        p.setStrokeWidth(Math.max(2.4f, w/160f));
        p.setColor(Color.rgb(228, 207, 255));
        canvas.drawPath(blades, p);
        p.setStyle(Paint.Style.FILL);
        p.setTextAlign(Paint.Align.CENTER);
        p.setTypeface(android.graphics.Typeface.create("sans-serif-black", android.graphics.Typeface.BOLD));
        p.setTextSize(Math.min(w*.148f, 67f * getResources().getDisplayMetrics().density));
        p.setColor(Color.rgb(240, 231, 255));
        canvas.drawText("FRAME.", cx, h*.69f, p);
        p.setTypeface(android.graphics.Typeface.create("sans-serif", android.graphics.Typeface.BOLD));
        p.setTextSize(Math.max(10f, w*.029f));
        p.setColor(Color.rgb(160, 125, 211));
        canvas.drawText("ARISE  •  YOUR ANIME UNIVERSE", cx, h*.74f, p);
        postInvalidateDelayed(50);
    }
}
