# Database design

```mermaid
erDiagram
  USER ||--o{ WEATHER_RECORD : owns
  USER ||--o{ FAVORITE : saves
  USER { uuid id PK string email UK string password_hash string display_name boolean is_active }
  WEATHER_RECORD { uuid id PK uuid user_id FK string guest_id string location_name date start_date date end_date json weather_data datetime fetched_at }
  FAVORITE { uuid id PK uuid user_id FK string name float latitude float longitude }
```

PostgreSQL is authoritative. JSON retains normalized provider payloads and provenance without allowing users to edit measurements. Indexed owner and location columns support scoped lists. User deletion cascades personal records and favorites.

