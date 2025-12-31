package main

import (
	"balkanid-backend/graph"
	"balkanid-backend/internal/config"
	"balkanid-backend/internal/db"
	"balkanid-backend/internal/middleware"
	"balkanid-backend/internal/s3client"
	"log"
	"net/http"

	"github.com/99designs/gqlgen/graphql/handler"
	"github.com/99designs/gqlgen/graphql/handler/transport"
	"github.com/99designs/gqlgen/graphql/playground"
	"github.com/rs/cors"
)

func main() {
	db.Connect()
	s3client.Init()
	config.LoadConfig()

	srv := handler.New(graph.NewExecutableSchema(graph.Config{Resolvers: &graph.Resolver{}}))

	// Add transports explicitly
	srv.AddTransport(transport.Options{})
	srv.AddTransport(transport.GET{})
	srv.AddTransport(transport.POST{})
	srv.AddTransport(transport.MultipartForm{}) // file uploads

	// Set up CORS
	c := cors.New(cors.Options{
		AllowedOrigins:   []string{"https://vit-2026-capstone-internship-hiring-chi.vercel.app"},
		AllowedMethods:   []string{"GET", "POST", "OPTIONS"},
		AllowedHeaders:   []string{"*"},
		AllowCredentials: true,
	})

	http.Handle("/query", c.Handler(middleware.AuthMiddleware(srv)))

	http.Handle("/", c.Handler(playground.Handler("GraphQL Playground", "/query")))

	log.Println("Server running at http://localhost:8080/")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
