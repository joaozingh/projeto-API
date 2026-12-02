Compilar o arquivo typescript 

npx.tsc

node dist/index.js
...
compilar o typescript

rodar o projeto: 
npm run start:watch
....

comando para entrar no postgres: 
psql -U postgres 

entrar direto no projeto_api: 
psql -U postgres -d projeto_api

o INT REFERENCES é um relacionamento no sql 
exemplo: situacoes_produto_id INT REFERENCES situacoes_produto(id)

validação de formulário//11 usará o yup 

bcryp usado para as senhas de usuarios

as alterações são feitas por meio do sql que é o comando ALTER TABLE 

o migrations é atualizar a cada mudança

autenticar por meio de email, senha e um Token, encontardo em login.ts

sobre a autenticação do token ele é identificado como correto pela assinatura o que garante a autenticidade.

Só o servidor conhece o JWT_SECRET (está no seu .env). Quando um token chega, o jwt.verify refaz esse cálculo com o cabeçalho e o conteúdo recebidos e compara com a assinatura que veio

DANDO UM RATE LIMIT CONTRA ABUSO, numéros excessivos de recuperação.
comando para instalar as dependências  :
//
npm install nodemailer express-rate-limit
npm install -D @types/nodemailer

senha: aSYMnPCBCQ1qDuhukA