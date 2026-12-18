package dev.yaziatlasi.reader;

// Do not let launcher extras, deep links or widgets supply an arbitrary URI.
final class Routes {
    static final String SITE = "https://atlas.example.org/";
    static final String COLLECTION = "dev.yaziatlasi.reader.COLLECTION";
    static final String PRACTICE = "dev.yaziatlasi.reader.PRACTICE";
    static final String NOTES = "dev.yaziatlasi.reader.NOTES";
    static final String PROGRESS = "dev.yaziatlasi.reader.PROGRESS";

    static String url(String action) {
        if (PRACTICE.equals(action)) return SITE + "#/read";
        if (COLLECTION.equals(action)) return SITE + "#/collection";
        if (NOTES.equals(action)) return SITE + "#/notes";
        if (PROGRESS.equals(action)) return SITE + "#/progress";
        return SITE;
    }
    private Routes() {}
}
