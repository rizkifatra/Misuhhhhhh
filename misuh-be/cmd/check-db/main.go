package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/joho/godotenv"
)

func main() {
	// 1. Load .env file if present
	_ = godotenv.Load()

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		fmt.Println("❌ DATABASE_URL is not set!")
		fmt.Println("👉 Create misuh-be/.env and add:")
		fmt.Println("   DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres")
		os.Exit(1)
	}

	fmt.Println("🔄 Connecting to Supabase Postgres...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	conn, err := pgx.Connect(ctx, dbURL)
	if err != nil {
		log.Fatalf("❌ Connection failed: %v\n", err)
	}
	defer conn.Close(context.Background())

	// 2. Ping check
	if err := conn.Ping(ctx); err != nil {
		log.Fatalf("❌ Ping failed: %v\n", err)
	}

	// 3. Query PostgreSQL version and tables count
	var version string
	if err := conn.QueryRow(ctx, "SELECT version()").Scan(&version); err != nil {
		log.Fatalf("❌ Query version failed: %v\n", err)
	}

	var tableCount int
	err = conn.QueryRow(ctx, "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'").Scan(&tableCount)
	if err != nil {
		log.Fatalf("❌ Query tables failed: %v\n", err)
	}

	fmt.Println("✅ Successfully connected to Supabase!")
	fmt.Printf("📦 PostgreSQL: %s\n", version[:30]+"...")
	fmt.Printf("📊 Public tables found: %d\n", tableCount)
}
