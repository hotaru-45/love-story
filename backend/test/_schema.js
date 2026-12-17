// Dựng schema GraphQL từ mọi file .gql (giống router/controllers/graphql.js)
// để test kiểu dữ liệu mà không cần nạp resolver/mongoose.
const path = require('path');
const { loadFilesSync } = require('@graphql-tools/load-files');
const { mergeTypeDefs } = require('@graphql-tools/merge');
const { buildASTSchema } = require('graphql');

function loadSchema() {
  const typeDefs = mergeTypeDefs(
    loadFilesSync(path.join(__dirname, '../graphql/schema/**'), { extensions: ['gql'] })
  );
  return buildASTSchema(typeDefs, { assumeValidSDL: true });
}

const fieldsOf = (type) => Object.keys(loadSchema().getType(type).getFields());

module.exports = { loadSchema, fieldsOf };
