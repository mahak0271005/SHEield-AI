# syntax=docker/dockerfile:1

FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN addgroup --system sheild && adduser --system --ingroup sheild sheild
COPY --from=build /app/target/*.jar app.jar
USER sheild
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]

