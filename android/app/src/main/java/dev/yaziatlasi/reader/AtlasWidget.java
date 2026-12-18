package dev.yaziatlasi.reader;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

// Static navigation only. The widget never displays private study records.
public final class AtlasWidget extends AppWidgetProvider {
    private static void link(Context context, RemoteViews views, int id, String action) {
        Intent launch = new Intent(context, AtlasActivity.class).setAction(action)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(id, PendingIntent.getActivity(context, id, launch,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.atlas_widget);
        link(context, views, R.id.home, Intent.ACTION_MAIN);
        link(context, views, R.id.collection, Routes.COLLECTION);
        link(context, views, R.id.practice, Routes.PRACTICE);
        link(context, views, R.id.notes, Routes.NOTES);
        link(context, views, R.id.progress, Routes.PROGRESS);
        manager.updateAppWidget(ids, views);
    }
}
