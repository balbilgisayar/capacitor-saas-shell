import java.io.File;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import javax.tools.ToolProvider;

/** Compiles the Android UrlPolicy and runs it against the fixtures shared with the TypeScript tests. */
public class UrlPolicyCheck {

    static final List<String> HOSTS = List.of("app.example.com", "login.sso.test", "*.tenant.test");

    public static void main(String[] args) throws Exception {
        Path out = Files.createTempDirectory("url-policy");
        String source = "android/app/src/main/java/com/example/saasshell/UrlPolicy.java";
        if (ToolProvider.getSystemJavaCompiler().run(null, null, null, "-d", out.toString(), source) != 0) System.exit(1);

        int failures = 0;
        int total = 0;
        try (URLClassLoader loader = new URLClassLoader(new URL[] { out.toUri().toURL() })) {
            Class<?> policy = loader.loadClass("com.example.saasshell.UrlPolicy");
            var classify = policy.getMethod("classify", String.class, String.class, List.class);
            var resolve = policy.getMethod("resolveDeepLink", String.class, String.class, List.class, String.class);

            for (String line : fixtures("navigation")) {
                String[] row = line.split("\t");
                java.net.URI uri = new java.net.URI(row[0]);
                String actual = classify.invoke(null, uri.getScheme(), uri.getHost(), HOSTS).toString().toLowerCase();
                failures += check(row[0], row[1], actual);
                total++;
            }
            for (String line : fixtures("deeplinks")) {
                String[] row = line.split("\t");
                Object actual = resolve.invoke(null, row[0], "https://app.example.com/dashboard", HOSTS, "myapp");
                failures += check(row[0], row[1], actual == null ? "-" : actual.toString());
                total++;
            }
        }
        System.out.println("UrlPolicy.java: " + (total - failures) + "/" + total + " fixtures passed");
        System.exit(failures == 0 ? 0 : 1);
    }

    static List<String> fixtures(String name) throws java.io.IOException {
        return Files.readAllLines(new File("tests/fixtures/" + name + ".tsv").toPath());
    }

    static int check(String input, String expected, String actual) {
        if (expected.equals(actual)) return 0;
        System.err.println("FAIL " + input + ": expected " + expected + ", got " + actual);
        return 1;
    }
}
