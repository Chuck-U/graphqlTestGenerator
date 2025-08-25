import readSchema from './src/readSchema'

const schemaPath = process.argv[2]

if (!schemaPath) {
  console.error('Please provide a schema path')
  process.exit(1)
}

export default async function main() {
  const schema = await readSchema('./schema.prisma')
  console.log(schema)
}

main()
