package app.forme.journal;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.drawable.ColorDrawable;
import android.view.View;
import androidx.core.view.ViewCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FormeWidget")
public class WidgetPlugin extends Plugin {
    /**
     * Swapping the root view's background resets the padding that keeps the page clear of the bars and keyboard.
     * SystemBars recolours a ColorDrawable in place, so this one stays put and ignores that colour.
     */
    private static class Strips extends ColorDrawable {
        int top;
        int bottom;
        private final Paint paint = new Paint();

        @Override
        public void draw(Canvas canvas) {
            Rect area = getBounds();
            paint.setColor(top);
            canvas.drawRect(area.left, area.top, area.right, area.centerY(), paint);
            paint.setColor(bottom);
            canvas.drawRect(area.left, area.centerY(), area.right, area.bottom, paint);
        }
    }

    private final Strips strips = new Strips();

    @PluginMethod
    public void update(PluginCall call) {
        Context context = getContext();
        SharedPreferences.Editor edit = context.getSharedPreferences(FormeWidget.STORE, Context.MODE_PRIVATE).edit();
        for (String key : new String[] { "paper", "ink", "title", "lines", "empty" }) edit.putString(key, call.getString(key, ""));
        edit.putString("day", FormeWidget.today());
        edit.commit();
        FormeWidget.refresh(context);
        call.resolve();
    }

    /** Colours the strips behind the system bars, which older WebViews leave outside the page. */
    @PluginMethod
    public void backdrop(PluginCall call) {
        int top;
        int bottom;
        try {
            top = Color.parseColor(call.getString("top", ""));
            bottom = Color.parseColor(call.getString("bottom", ""));
        } catch (IllegalArgumentException | StringIndexOutOfBoundsException e) {
            call.reject("Not a colour");
            return;
        }
        getActivity().runOnUiThread(() -> {
            View root = getActivity().getWindow().getDecorView();
            strips.top = top;
            strips.bottom = bottom;
            if (root.getBackground() == strips) {
                strips.invalidateSelf();
            } else {
                root.setBackground(strips);
                ViewCompat.requestApplyInsets(root);
            }
            call.resolve();
        });
    }
}
