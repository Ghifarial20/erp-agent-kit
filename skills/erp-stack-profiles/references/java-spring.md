# Profil: Java / Kotlin — Spring Boot

| Aspek | Nilai |
|---|---|
| Build / dev | Maven `./mvnw spring-boot:run` atau Gradle `./gradlew bootRun` |
| Lint / static analysis | Spotless + Checkstyle/ktlint; SpotBugs/Error Prone |
| Test | JUnit 5 + AssertJ; `@SpringBootTest` + Testcontainers (Postgres); ArchUnit untuk menegakkan batas modul |
| ORM | Spring Data JPA (Hibernate) atau jOOQ |
| Migrasi | Flyway (`src/main/resources/db/migration/V<n>__desc.sql`) atau Liquibase |
| Transaksi | `@Transactional` di layer service |
| Row lock | `@Lock(LockModeType.PESSIMISTIC_WRITE)`; optimistic: `@Version` |
| Decimal | `BigDecimal` dengan `RoundingMode` eksplisit; kolom `NUMERIC(18,2)` |
| Validasi | Jakarta Bean Validation (`@Valid`, `@NotNull`, `@DecimalMin`) |
| RBAC | Spring Security + `@PreAuthorize("hasAuthority('po.approve')")` |
| Audit log | Hibernate Envers atau `@EntityListeners` + tabel audit |
| Modularitas | Spring Modulith (paket per modul, event antarmodul) |
| Antrian | Spring + RabbitMQ/Kafka, atau JobRunr |
| Audit dependency | OWASP Dependency-Check atau `./gradlew dependencyCheckAnalyze` |
| Docker | `eclipse-temurin:21-jre` atau Buildpacks (`bootBuildImage`), non-root |
| Hemat output | `./mvnw -q test -Dtest='<Modul>*'` atau `./gradlew test --tests '*<Modul>*' -q`; Spotless `-q` |

Struktur: `com.Ghifarial20.erp.<modul>.{api, application, domain, infrastructure}`.
