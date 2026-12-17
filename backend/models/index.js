var mongoose = require('mongoose');
const { LRUCache } = require('lru-cache');
const logger = require('../logger');

module.exports = {
    isValidTenant,
    connectBase,
    Users: (idTenant) => {
        return getModelByTenant(idTenant, 'users', require('./schemas/T1001_Users'));
    },
    LogAPI: (idTenant) => {
        return getModelByTenant(idTenant, 'logs-apis', require('./schemas/T0001_LogApis'));
    },
    LogLogin: (idTenant) => {
        return getModelByTenant(idTenant, 'logs-logins', require('./schemas/T0002_LogLogins'));
    },
    UserMasters: () => {
        return getModelByTenant('master', 'user-masters', require('./schemas/T0000_UserMasters'));
    },
    Companies: () => {
        return getModelByTenant('master', 'companies', require('./schemas/T0000_Companies'));
    },
    BlockLoginAccess: () => {
        return getModelByTenant('master', 'block-login-accesses', require('./schemas/T0000_BlockLoginAccess'));
    },
    RoleControl: (idTenant) => {
        return getModelByTenant(idTenant, 'role-controls', require('./schemas/T1002_RoleControl'));
    },
    UploadFiles: (idTenant) => {
        return getModelByTenant(idTenant, 'upload-files', require('./schemas/T1004_UploadFiles'));
    },
    SystemLogs: (idTenant) => {
        return getModelByTenant(idTenant, 'system-logs', require('./schemas/T1007_SystemLogs'));
    },
    LoveStorySettings: (idTenant) => {
        return getModelByTenant(idTenant, 'love-story-settings', require('./schemas/T2001_LoveStorySettings'));
    },
    StoryChapters: (idTenant) => {
        return getModelByTenant(idTenant, 'story-chapters', require('./schemas/T2002_StoryChapters'));
    },
    GalleryPhotos: (idTenant) => {
        return getModelByTenant(idTenant, 'gallery-photos', require('./schemas/T2003_GalleryPhotos'));
    },
    ChatMessages: (idTenant) => {
        return getModelByTenant(idTenant, 'chat-messages', require('./schemas/T2004_ChatMessages'));
    },
    CheckIns: (idTenant) => {
        return getModelByTenant(idTenant, 'check-ins', require('./schemas/T2005_CheckIns'));
    },
    SharedNotes: (idTenant) => {
        return getModelByTenant(idTenant, 'shared-notes', require('./schemas/T2006_SharedNotes'));
    },
    DailyAnswers: (idTenant) => {
        return getModelByTenant(idTenant, 'daily-answers', require('./schemas/T2007_DailyAnswers'));
    },
    CoupleEvents: (idTenant) => {
        return getModelByTenant(idTenant, 'couple-events', require('./schemas/T2008_CoupleEvents'));
    },
    BucketItems: (idTenant) => {
        return getModelByTenant(idTenant, 'bucket-items', require('./schemas/T2010_BucketItems'));
    },
    PushSubscriptions: (idTenant) => {
        return getModelByTenant(idTenant, 'push-subscriptions', require('./schemas/T2011_PushSubscriptions'));
    },
    DebtItems: (idTenant) => {
        return getModelByTenant(idTenant, 'debt-items', require('./schemas/T2012_DebtItems'));
    },
    DebtBook: (idTenant) => {
        return getModelByTenant(idTenant, 'debt-book', require('./schemas/T2013_DebtBook'));
    },
    TimeCapsules: (idTenant) => {
        return getModelByTenant(idTenant, 'time-capsules', require('./schemas/T2009_TimeCapsules'));
    },
    Pings: (idTenant) => {
        return getModelByTenant(idTenant, 'pings', require('./schemas/T2014_Pings'));
    },
    DailyQuestionDays: (idTenant) => {
        return getModelByTenant(idTenant, 'daily_question_days', require('./schemas/T2015_DailyQuestionDays'));
    },
};

const mongoOption = {
    autoIndex: process.env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 15000,
};

// Mọi model đều đi qua `baseConn` (KHÔNG phải connection mặc định của
// mongoose). Nếu lần kết nối ĐẦU TIÊN của baseConn thất bại, Mongoose không tự
// thử lại → mọi query bị buffer rồi lỗi "buffering timed out after 10000ms"
// trong khi server vẫn chạy (healthz vẫn ok). Nên phải await kết nối này lúc
// khởi động, thử lại vài lần, và ném lỗi nếu vẫn không được.
async function connectBase(retries = 5) {
    if (!process.env.MONGODB_DATA_URL) throw new Error('Missing env MONGODB_DATA_URL');
    for (let attempt = 1; ; attempt++) {
        const conn = getBaseConnection();
        try {
            await conn.asPromise();
            return conn;
        } catch (err) {
            logger.error(`mongo base connection FAILED (attempt ${attempt}/${retries}): ${err.message}`);
            if (baseConn === conn) baseConn = null;
            await conn.close().catch(() => {});
            if (attempt >= retries) throw err;
            await new Promise((r) => setTimeout(r, 3000 * attempt));
        }
    }
}

let baseConn = null;
const getBaseConnection = () => {
    if (baseConn) return baseConn;
    baseConn = mongoose.createConnection(process.env.MONGODB_DATA_URL, mongoOption);
    logger.info('mongo base connection NEW');
    baseConn.on('open', () => logger.info('mongo base connection OPEN'));
    baseConn.on('reconnected', () => logger.info('mongo base connection RECONNECTED'));
    baseConn.on('disconnected', () => logger.info('mongo base connection DISCONNECTED'));
    baseConn.on('close', () => logger.info('mongo base connection CLOSE'));
    baseConn.on('error', (err) => logger.error(err.stack ? err.stack : err.message));
    return baseConn;
};

const getModelByTenant = (tenantId, modelName, modelSchema) => {
    const dbName = `${process.env.NAME_APP}_${tenantId}`;
    const db = getBaseConnection().useDb(dbName, { useCache: true });
    return db.model(modelName, modelSchema);
};

const tenantValidCache = new LRUCache({ max: 5000, ttl: 5 * 60 * 1000 }); // 5 phút

async function isValidTenant(tenantId) {
    if (!tenantId || typeof tenantId !== 'string') return false;
    if (tenantId === 'master') return true;

    const cached = tenantValidCache.get(tenantId);
    if (cached !== undefined) return cached;

    let valid = false;
    try {
        const company = await module.exports
            .Companies()
            .findOne({ id_tenant: tenantId })
            .select('_id')
            .lean();
        valid = !!company;
    } catch (e) {
        logger.error('isValidTenant error: ' + (e?.message ?? e));
        return false;
    }
    tenantValidCache.set(tenantId, valid);
    return valid;
}
