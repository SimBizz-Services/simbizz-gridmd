# Desktop and Java direction

The suite is currently an offline-capable web application. Preserve the existing static web edition and its native GridMD / sboffice file formats. A cross-platform Java client can be added, but switching the entire application to Java would require replacing the current browser-based rendering, editing and storage layers.

## Preferred evaluation

- **JavaFX desktop**: use a supported Java/OpenJDK LTS release and matching OpenJFX libraries. JavaFX supplies an application window, menu bar and native multi-window stage management. It is a separate runtime component, not part of every Java installation.
- **Portable core**: retain the versioned native file specifications, model validations and compatibility fixtures. Evaluate JavaFX WebView embedding versus implementing native JavaFX editors. A WebView prototype must validate JavaScript features, downloads, storage, file picker, print and offline behavior before being selected. Avoid an assumption that browser APIs work unchanged.
- **Packaging**: a developer-facing build may use Java and compatible JavaFX runtime packages; distribute self-contained platform-specific builds with jpackage for Windows, Linux and macOS when verified. Build on each target platform. Benchmark startup, RAM and packaged size before committing to a runtime.
- **Mobile**: Android and iOS are not ordinary desktop Java-runtime targets. Keep the responsive web/PWA for these platforms and evaluate dedicated mobile packaging later.

Do not rewrite or remove the published web app until the desktop prototype demonstrably preserves existing functionality and the lightweight design goal. No Java binary is included in this interface update.

References:
- OpenJFX getting started: https://openjfx.io/openjfx-docs/
- Oracle packaging overview: https://docs.oracle.com/en/java/javase/26/jpackage/packaging-overview.html
