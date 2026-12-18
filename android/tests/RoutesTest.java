package dev.yaziatlasi.reader;

import java.net.URI;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public final class RoutesTest {
    private static final String ROOT = "https://atlas.example.org/";
    private static int tests;
    private static void check(String action, String path) {
        String value = Routes.url(action);
        URI uri = URI.create(value);
        if (!value.equals(ROOT + path) || !uri.getScheme().equals("https") ||
                uri.getUserInfo() != null || uri.getQuery() != null || uri.getPort() != -1)
            throw new AssertionError("Unexpected launch target for " + action);
        tests++;
    }
    public static void main(String[] args) {
        check("android.intent.action.MAIN", "");
        check(Routes.COLLECTION, "#/collection");
        check(Routes.PRACTICE, "#/read");
        check(Routes.PROGRESS, "#/progress");
        check(Routes.NOTES, "#/notes");
        check(null, "");
        check("", "");
        check("android.intent.action.VIEW", "");
        check("dev.yaziatlasi.reader.NOTES/top", "");
        check("https://other.example/#/read", "");
        Set<String> shortcuts = new HashSet<>(Arrays.asList(Routes.PROGRESS, Routes.COLLECTION, Routes.NOTES, Routes.PRACTICE));
        if (args.length != 4 || !shortcuts.equals(new HashSet<>(Arrays.asList(args))))
            throw new AssertionError("Shortcut action mismatch");
        System.out.println(tests + " route checks and 4 launcher shortcut targets passed.");
    }
}
