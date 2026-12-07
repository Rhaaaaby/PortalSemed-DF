<?php

namespace App\Models;

use PDO;
use App\Database\Connection;
use App\Services\ImageStorage;
use App\Services\RichTextContent;

class Noticia
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = Connection::connect();
    }

    // LISTAR TODAS AS NOTÍCIAS
    public function all(): array
    {
        $stmt = $this->pdo->query(
            "SELECT
                id,
                title,
                content,
                author_id,
                created_at,
                updated_at,
                categoria,
                imagem
            FROM posts
            ORDER BY created_at DESC"
        );

        return array_map(
            fn(array $noticia): array => $this->withPublicImageUrl($noticia),
            $stmt->fetchAll()
        );
    }

    public function recentExcluding(int $id, int $limit = 6): array
    {
        $limit = max(1, min($limit, 12));
        $stmt = $this->pdo->prepare(
            "SELECT
                id,
                title,
                content,
                author_id,
                created_at,
                updated_at,
                categoria,
                imagem
            FROM posts
            WHERE id <> :id
            ORDER BY created_at DESC
            LIMIT :limit"
        );
        $stmt->bindValue(':id', $id, PDO::PARAM_INT);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(
            fn(array $noticia): array => $this->withPublicImageUrl($noticia),
            $stmt->fetchAll()
        );
    }

    // BUSCAR UMA NOTÍCIA PELO ID
    public function find(int $id): ?array
    {
        $stmt = $this->pdo->prepare(
            "SELECT
                id,
                title,
                content,
                author_id,
                created_at,
                updated_at,
                categoria,
                imagem
            FROM posts
            WHERE id = :id"
        );

        $stmt->execute([
            ':id' => $id
        ]);

        $noticia = $stmt->fetch();

        return $noticia ? $this->withPublicImageUrl($noticia) : null;
    }

    // CRIAR UMA NOTÍCIA
    public function create(array $data): bool
    {
        $stmt = $this->pdo->prepare(
            "INSERT INTO posts (
                title,
                content,
                author_id,
                created_at,
                categoria,
                imagem
            )
            VALUES (
                :title,
                :content,
                :author_id,
                CURRENT_TIMESTAMP AT TIME ZONE 'UTC',
                :categoria,
                :imagem
            )"
        );

        return $stmt->execute([
            ':title' => trim($data['title']),
            ':content' => RichTextContent::sanitize(trim($data['content'])),
            ':author_id' => $data['author_id'] ?? null,
            ':categoria' => $data['categoria'] ?? null,
            ':imagem' => $data['imagem'] ?? null
        ]);
    }

    // ATUALIZAR UMA NOTÍCIA
    public function update(int $id, array $data): bool
    {
        $stmt = $this->pdo->prepare(
            "UPDATE posts
            SET
                title = :title,
                content = :content,
                author_id = :author_id,
                categoria = :categoria,
                imagem = :imagem,
                updated_at = CURRENT_TIMESTAMP AT TIME ZONE 'UTC'
            WHERE id = :id"
        );

        return $stmt->execute([
            ':title' => trim($data['title']),
            ':content' => RichTextContent::sanitize(trim($data['content'])),
            ':author_id' => $data['author_id'] ?? null,
            ':categoria' => $data['categoria'] ?? null,
            ':imagem' => $data['imagem'] ?? null,
            ':id' => $id
        ]);
    }

    // DELETAR UMA NOTÍCIA
    public function delete(int $id): bool
    {
        $stmt = $this->pdo->prepare(
            "DELETE FROM posts
            WHERE id = :id"
        );

        return $stmt->execute([
            ':id' => $id
        ]);
    }

    private function withPublicImageUrl(array $noticia): array
    {
        $noticia['content'] = RichTextContent::sanitize((string) $noticia['content']);
        $noticia['imagem'] = ImageStorage::publicUrl(
            isset($noticia['imagem']) ? (string) $noticia['imagem'] : null
        );

        return $noticia;
    }
}
