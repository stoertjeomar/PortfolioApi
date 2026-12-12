# Fase 1: de API bouwen met de .NET SDK
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet restore PortfolioApi/PortfolioApi.csproj
RUN dotnet publish PortfolioApi/PortfolioApi.csproj -c Release -o /out --no-restore /p:UseAppHost=false

# Fase 2: alleen de runtime, met daarin het resultaat van fase 1
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080
COPY --from=build /out .
# Niet als admin (root) draaien
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "PortfolioApi.dll"]
