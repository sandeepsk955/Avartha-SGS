# Stage 1: Build React app
FROM node:20.19.1-slim AS build
 
WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps
COPY . .
RUN npm run build
 
# Stage 2: Serve the production build
FROM node:20.19.1-slim
 
WORKDIR /app
RUN npm install -g serve
 
COPY --from=build /app/build ./build
 
EXPOSE 5011
CMD ["serve", "-s", "build", "-l", "5011"]