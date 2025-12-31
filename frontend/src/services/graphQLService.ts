import { GraphQLClient, gql } from 'graphql-request';

const API_ENDPOINT = `${process.env.NEXT_PUBLIC_BACKEND}/query`;

export const getClient = (token?: string | null): GraphQLClient => {
  return new GraphQLClient(API_ENDPOINT, {
    headers: {
      Authorization: token ? `Bearer ${token}` : '',
    },
  });
};

// =================================================================
// AUTHENTICATION & USER QUERIES
// =================================================================

export const LOGIN_MUTATION = gql`
  mutation LoginUser($input: LoginUserInput!) {
    loginUser(input: $input) {
      token
      user {
        id
        username
        email
      }
    }
  }
`;

export const REGISTER_MUTATION = gql`
  mutation RegisterUser($input: RegisterUserInput!) {
    registerUser(input: $input) {
      id
      username
      email
    }
  }
`;

export const GET_USERS_BY_EMAILS_QUERY = gql`
  query GetUsersByEmails($emails: [String!]!) {
    usersByEmails(emails: $emails) {
      id
      email
      username
    }
  }
`;


// =================================================================
// FILE & DIRECTORY QUERIES
// =================================================================

export const LIST_DIRECTORY_QUERY = gql`
  query ListDirectory($path: String!) {
    listDirectory(path: $path) {
      vaultFileCount 
      contents {     
        __typename
        ... on File {
          id
          name
          path
          metadata {
            size
            mime
          }
          access
          createdAt
          shareLink
        }
        ... on Folder {
          name
          path
        }
      }
    }
  }
`;

export const SEARCH_MY_FILES_QUERY = gql`
  query SearchMyFiles($query: String!, $filters: FileFilters) {
    searchMyFiles(query: $query, filters: $filters) {
      __typename
      ... on File {
        id
        name
        path
        metadata {
          size
          mime
        }
        access
        createdAt
      }
      ... on Folder {
        name
        path
      }
    }
  }
`



// =================================================================
// SHARING MUTATIONS
// =================================================================

export const CREATE_SHARE_LINK_MUTATION = gql`
  mutation CreateShareLink($filePath: String!, $access: String!, $allowedUserEmails: [String!]) {
    createShareLink(filePath: $filePath, access: $access, allowedUserEmails: $allowedUserEmails)
  }
`;

export const REVOKE_SHARE_LINK_MUTATION = gql`
    mutation RevokeShareLink($filePath: String!) {
        revokeShareLink(filePath: $filePath)
    }
`;

// =================================================================
// FILE MANAGEMENT MUTATIONS
// =================================================================

export const UPLOAD_FILES_MUTATION = gql`
  mutation UploadFiles($uploads: [UploadFileInput!]!) {
    uploadFiles(uploads: $uploads) {
      id
      name
      path
    }
  }
`;

export const DELETE_RESOURCE_MUTATION = gql`
    mutation DeleteResource($path: String!) {
        deleteResource(path: $path)
    }
`;

export const MOVE_RESOURCE_MUTATION = gql`
    mutation MoveResource($sourcePath: String!, $destinationPath: String!) {
        moveResource(sourcePath: $sourcePath, destinationPath: $destinationPath)
    }
`;

// =================================================================
// SHARE LINK QUERIES & MUTATIONS
// =================================================================

export const RESOLVE_SHARE_LINK_QUERY = gql`
  query ResolveSharedLink($linkToken: String!) {
    resolveSharedLink(linkToken: $linkToken) {
      id
      name
      path
      metadata {
        size
        mime
      }
      access
      createdAt
      shareLink
    }
  }
`;

export const ADD_TO_VAULT_MUTATION = gql`
  mutation AddSharedFileToVault($linkToken: String!, $destinationPath: String!) {
    addSharedFileToVault(linkToken: $linkToken, destinationPath: $destinationPath) {
      id
      name
      path
    }
  }
`;

export const GET_STATS_QUERY = gql`
  query GetFileStats {
    getFileStats {
      dedupSize
      originalSize
      publicFiles {
        id
        name
        downloadCount
      }
    }
  }
`;

export const GET_DOWNLOAD_URL_QUERY = gql`
  query GetDownloadURL($linkToken: String, $filePath: String) {
    getDownloadURL(linkToken: $linkToken, filePath: $filePath)
  }
`;