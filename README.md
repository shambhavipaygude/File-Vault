<a id="readme-top"></a>

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#features">Features</a></li>
        <li><a href="#built-with">Built With</a></li>
      </ul>
      <a href="#demonstration">Demonstration</a>
      <a href="#Implementation">Implementation</a>
      <a href="#Deployment-Link">Deployment Link</a>
    </li>
    <li>
      <a href="#manual-setup">Manual Setup</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
    <li><a href="#usage">Usage</a></li>
  </ol>
</details>

---

## About The Project

**File Vault** is a secure file storage system designed to provide **efficient storage, powerful search capabilities, and controlled file sharing**. It helps users manage their files with intelligent **deduplication**, advanced filtering, and **secure sharing options** while maintaining **optimal storage utilization** and performance.

---

### Features 

- **Smart file deduplication** - Automatically detect and eliminate duplicate files using SHA256 content hashing. 
- **Flexible sharing options** - Share files publicly, privately, or with specific users. 
- **Storage analytics** - Track storage usage, savings, and download statistics.  
- **Advanced search & filtering** - Find files instantly by name, type and date. 
- **Drag & drop uploads** - Seamless multiple file upload experience.  

---

### Built With 

- [Go (GoLang)](https://go.dev/)
- [PostgreSQL](https://www.postgresql.org/)
- [Next.JS](https://nextjs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- [GraphQL](https://graphql.org/)
- [AWS RDS and S3 Storage](https://aws.amazon.com/)

---

## Demonstration 
https://github.com/user-attachments/assets/99782619-bd72-4fd7-bd07-c69a9aba87d1


## Implementation

- **Cloud Infrastructure Setup** - Provisioned a PostgreSQL database on AWS RDS and an S3 bucket for object storage.
- **Backend Development** - Built a GraphQL API in Go using GORM, which was tested incrementally with Postman. 
- **Frontend Development** - Created a modern and type-safe user interface with Next.js and TypeScript. 
- **Integration** - Connected the Next.js frontend to the Go backend's GraphQL API to enable full-stack functionality.
- **Deployment** - Deployed the Go backend to AWS EC2 and the Next.js frontend to Vercel for global hosting.

## Deployment Link
https://vit-2026-capstone-internship-hiring-chi.vercel.app

## Manual Setup
### Prerequisites

  ```sh
  npm install npm@latest -g
  ```

### Installation

1. Clone the repo
   ```sh
   git clone https://github.com/BalkanID-University/vit-2026-capstone-internship-hiring-task-shambhavipaygude 
   ```
2. Set up the database (PostgreSQL)
   ```sh
   createdb filevault
   psql -d filevault -c "CREATE USER filevault WITH PASSWORD 'your_password';"
   psql -d filevault -c "GRANT ALL PRIVILEGES ON DATABASE filevault TO filevault;"
   ```
3. Backend Setup
   ```sh
   # Navigate to backend directory
   cd backend
   
   # Install Go dependencies
   go mod tidy
   
   # Create .env file for backend
   cp .env.example .env
   ```
4. Configure backend environment variables in same directory as main.go
   ```sh
   DB_HOST=localhost
   DB_PORT=port
   DB_NAME=your_db_name
   DB_USER=your_db_user
   DB_PASSWORD=your_password
   JWT_SECRET=your_jwt_secret_key
   ```

4. Frontend Setup
   ```sh
   # Navigate to frontend directory (from project root)
   cd frontend
   
   # Install NPM packages
   npm install
   
   # Create .env file for frontend
   cp .env.example .env
   ```

4. Configure frontend environment variables in frontend/.env
   ```sh
   NEXT_APP_API_URL=http://localhost:8080
   NEXT_APP_GRAPHQL_URL=http://localhost:8080/graphql
   ```


## Usage
1. Start the PostgreSQL database service.
2. Run database migrations.
    ```sh
   migrate -path backend/migrations -database "your_database_url" up
   ```
2. Start the backend server.
    ```sh
   cd backend
   go run cmd/server/main.go
   ```
   
3. In a new terminal, start the frontend development server.
    ```sh
   cd frontend
   npm run dev
   ```


