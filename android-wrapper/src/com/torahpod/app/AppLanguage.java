package com.torahpod.app;

import android.content.Context;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.view.View;
import java.util.Locale;

final class AppLanguage {
    private AppLanguage() {}

    private static String language(Context context) {
        return context.getSharedPreferences("torahpod", Context.MODE_PRIVATE).getString("language", "he");
    }

    static int direction(Context context) {
        return "he".equals(language(context)) ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR;
    }

    static Resources resources(Context context) {
        Configuration config = new Configuration(context.getResources().getConfiguration());
        config.setLocale(Locale.forLanguageTag(language(context)));
        return context.createConfigurationContext(config).getResources();
    }
}
