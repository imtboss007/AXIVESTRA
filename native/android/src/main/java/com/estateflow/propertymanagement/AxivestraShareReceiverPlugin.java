package com.estateflow.propertymanagement;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AxivestraShareReceiver")
public class AxivestraShareReceiverPlugin extends Plugin {
    private static final String PREFS = "axivestra_share_receiver";
    private static final String PENDING_KEY = "pending_share";
    private static final long MAX_FILE_BYTES = 250L * 1024L * 1024L;
    private static volatile AxivestraShareReceiverPlugin activePlugin;
    private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();

    @Override
    public void load() {
        super.load();
        activePlugin = this;
        Intent launchIntent = getActivity() != null ? getActivity().getIntent() : null;
        handleIncomingIntent(launchIntent);
    }

    static void dispatchIntent(Intent intent) {
        AxivestraShareReceiverPlugin plugin = activePlugin;
        if (plugin != null) plugin.handleIncomingIntent(intent);
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action) && !Intent.ACTION_SEND_MULTIPLE.equals(action)) return;
        ioExecutor.execute(() -> processIncomingIntent(intent));
    }

    private void processIncomingIntent(Intent intent) {
        if (intent == null) return;
        JSObject payload = new JSObject();
        payload.put("id", UUID.randomUUID().toString());
        payload.put("sharedAt", System.currentTimeMillis());
        payload.put("mimeType", intent.getType() == null ? "" : intent.getType());

        CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        CharSequence subject = intent.getCharSequenceExtra(Intent.EXTRA_SUBJECT);
        payload.put("text", text == null ? "" : text.toString());
        payload.put("subject", subject == null ? "" : subject.toString());

        JSArray files = new JSArray();
        Set<String> seen = new LinkedHashSet<>();
        ArrayList<Uri> streams = new ArrayList<>();

        try {
            Object single = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (single instanceof Uri) streams.add((Uri) single);
        } catch (Exception ignored) { }

        try {
            ArrayList<Uri> multiple = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (multiple != null) streams.addAll(multiple);
        } catch (Exception ignored) { }

        ClipData clipData = intent.getClipData();
        if (clipData != null) {
            for (int index = 0; index < clipData.getItemCount(); index++) {
                Uri uri = clipData.getItemAt(index).getUri();
                if (uri != null) streams.add(uri);
                if (text == null && clipData.getItemAt(index).getText() != null) {
                    payload.put("text", clipData.getItemAt(index).getText().toString());
                }
            }
        }

        for (Uri uri : streams) {
            if (uri == null || !seen.add(uri.toString())) continue;
            try {
                files.put(copySharedUri(uri));
            } catch (Exception error) {
                JSObject failed = new JSObject();
                failed.put("name", "Shared attachment");
                failed.put("mimeType", "");
                failed.put("error", error.getMessage() == null ? "Could not copy the shared attachment." : error.getMessage());
                files.put(failed);
            }
        }
        payload.put("files", files);

        if (payload.optString("text").trim().isEmpty() && files.length() == 0) return;
        if (getActivity() == null) return;
        getActivity().runOnUiThread(() -> {
            if (getContext() == null) return;
            getContext().getSharedPreferences(PREFS, 0).edit().putString(PENDING_KEY, payload.toString()).apply();
            notifyListeners("sharedContent", payload, true);
        });
    }

    private JSObject copySharedUri(Uri uri) throws Exception {
        ContentResolver resolver = getContext().getContentResolver();
        String displayName = "shared-file";
        String mimeType = resolver.getType(uri);
        Cursor cursor = null;
        try {
            cursor = resolver.query(uri, null, null, null, null);
            if (cursor != null && cursor.moveToFirst()) {
                int nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (nameIndex >= 0) {
                    String found = cursor.getString(nameIndex);
                    if (found != null && !found.trim().isEmpty()) displayName = found;
                }
            }
        } finally {
            if (cursor != null) cursor.close();
        }

        String safeName = displayName.replaceAll("[^A-Za-z0-9._-]", "_");
        if (safeName.isEmpty()) safeName = "shared-file";
        File directory = new File(getContext().getCacheDir(), "axivestra-shared");
        if (!directory.exists() && !directory.mkdirs()) throw new IllegalStateException("Could not create the AXIVESTRA share cache.");
        File target = new File(directory, UUID.randomUUID().toString() + "-" + safeName);

        long total = 0;
        byte[] buffer = new byte[64 * 1024];
        try (InputStream input = resolver.openInputStream(uri);
             FileOutputStream output = new FileOutputStream(target)) {
            if (input == null) throw new IllegalStateException("The shared file could not be opened.");
            int read;
            while ((read = input.read(buffer)) != -1) {
                total += read;
                if (total > MAX_FILE_BYTES) {
                    output.close();
                    target.delete();
                    throw new IllegalStateException("Shared files are limited to 250 MB each.");
                }
                output.write(buffer, 0, read);
            }
            output.flush();
        } catch (Exception error) {
            target.delete();
            throw error;
        }

        JSObject result = new JSObject();
        result.put("name", displayName);
        result.put("mimeType", mimeType == null ? "application/octet-stream" : mimeType);
        result.put("filePath", target.getAbsolutePath());
        result.put("sizeBytes", target.length());
        return result;
    }

    @PluginMethod
    public void getPendingShare(PluginCall call) {
        String saved = getContext().getSharedPreferences(PREFS, 0).getString(PENDING_KEY, "");
        if (saved == null || saved.isEmpty()) {
            call.resolve(new JSObject());
            return;
        }
        try {
            call.resolve(new JSObject(saved));
        } catch (Exception error) {
            call.reject("The saved Android share payload could not be read.");
        }
    }

    @PluginMethod
    public void clearPendingShare(PluginCall call) {
        getContext().getSharedPreferences(PREFS, 0).edit().remove(PENDING_KEY).apply();
        File directory = new File(getContext().getCacheDir(), "axivestra-shared");
        File[] files = directory.listFiles();
        if (files != null) {
            for (File file : files) {
                try { file.delete(); } catch (Exception ignored) { }
            }
        }
        call.resolve();
    }
}
