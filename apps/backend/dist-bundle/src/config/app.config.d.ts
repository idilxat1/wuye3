declare const _default: () => {
    nodeEnv: string;
    app: {
        port: number;
    };
    database: {
        url: string;
    };
    auth: {
        jwtSecret: string;
        jwtExpiresIn: string;
    };
};
export default _default;
