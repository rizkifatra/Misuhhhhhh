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
	// 1. Load .env file if present (search current and parent dirs)
	_ = godotenv.Load()
	_ = godotenv.Load("../../.env")
	_ = godotenv.Load("../.env")

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		fmt.Println("DATABASE_URL is not set!")
		fmt.Println("Create misuh-be/.env and add:")
		fmt.Println("DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres")
		os.Exit(1)
	}

	fmt.Println("Connecting to Supabase Postgres...")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	cfg, err := pgx.ParseConfig(dbURL)
	if err != nil {
		log.Fatalf("ParseConfig failed: %v\n", err)
	}
	cfg.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol

	conn, err := pgx.ConnectConfig(ctx, cfg)
	if err != nil {
		log.Fatalf("Connection failed: %v\n", err)
	}
	defer conn.Close(context.Background())

	// 2. Ping check
	if err := conn.Ping(ctx); err != nil {
		log.Fatalf("Ping failed: %v\n", err)
	}

	// 3. Query PostgreSQL version and tables count
	var version string
	if err := conn.QueryRow(ctx, "SELECT version()").Scan(&version); err != nil {
		log.Fatalf("Query version failed: %v\n", err)
	}

	fmt.Println("Successfully connected to Supabase!")
	fmt.Printf("PostgreSQL: %s\n\n", version[:30]+"...")

	rows, err := conn.Query(ctx, `
		SELECT table_name 
		FROM information_schema.tables 
		WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
		ORDER BY table_name;
	`)
	if err != nil {
		log.Fatalf("Query tables failed: %v\n", err)
	}
	defer rows.Close()

	var tables []string
	for rows.Next() {
		var t string
		if err := rows.Scan(&t); err == nil {
			tables = append(tables, t)
		}
	}
	rows.Close()

	fmt.Println("Tables and Row Counts:")
	for _, t := range tables {
		var count int
		_ = conn.QueryRow(ctx, fmt.Sprintf("SELECT count(*) FROM public.%s", t)).Scan(&count)
		fmt.Printf(" - %-20s : %d rows\n", t, count)
	}
}
