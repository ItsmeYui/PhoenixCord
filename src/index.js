require('dotenv').config();
const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle, 
    Events 
} = require('discord.js');
const express = require('express');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const config = {
    token: process.env.BOT_TOKEN,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    guildId: process.env.GUILD_ID,
    roleId: process.env.ROLE_ID,
    redirectUri: process.env.REDIRECT_URI,
    port: process.env.PORT || 3000,
    ownerIds: process.env.OWNER_IDS ? process.env.OWNER_IDS.split(',') : []
};

const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ] 
});

const app = express();
const dbPath = path.join(__dirname, '../data/users.json');

app.use((req, res, next) => {
    res.setHeader('ngrok-skip-browser-warning', 'true');
    next();
});

if (!fs.existsSync(path.join(__dirname, '../data'))) fs.mkdirSync(path.join(__dirname, '../data'), { recursive: true });
if (!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, JSON.stringify([]));

const sendUnauthorizedEmbed = async (message) => {
    const embed = new EmbedBuilder()
        .setTitle('🚫 Access Denied')
        .setDescription('You do not have the "Superuser" permissions required to execute this vital command.')
        .setColor(0xED4245)
        .setFooter({ text: 'Security Violation Logged' })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
};

function saveOrUpdateUser(userData) {
    try {
        let users = JSON.parse(fs.readFileSync(dbPath, 'utf8') || "[]");
        const index = users.findIndex(u => u.id === userData.id);
        if (index > -1) {
            users[index] = { ...users[index], ...userData };
        } else {
            users.push(userData);
        }
        fs.writeFileSync(dbPath, JSON.stringify(users, null, 2));
    } catch (err) {
        console.error(`[Database Error] ${err.message}`);
    }
}

app.get('/callback', async (req, res) => {
    const code = req.query.code;
    if (!code) return res.status(400).send('No code provided.');

    try {
        const tokenResponse = await axios.post('https://discord.com/api/oauth2/token', new URLSearchParams({
            client_id: config.clientId,
            client_secret: config.clientSecret,
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: config.redirectUri,
        }), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });

        const { access_token, refresh_token } = tokenResponse.data;
        const userRes = await axios.get('https://discord.com/api/users/@me', {
            headers: { Authorization: `Bearer ${access_token}` }
        });

        saveOrUpdateUser({
            id: userRes.data.id,
            username: userRes.data.username,
            accessToken: access_token,
            refreshToken: refresh_token,
            verifiedAt: new Date().toISOString()
        });

        const guild = client.guilds.cache.get(config.guildId);
        if (guild) {
            const member = await guild.members.fetch(userRes.data.id).catch(() => null);
            if (member) await member.roles.add(config.roleId).catch(() => {});
        }

        res.send(`
            <body style="background-color: #2c2f33; color: white; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
                <div style="text-align: center; border: 2px solid #5865f2; padding: 50px; border-radius: 20px; background: #23272a;">
                    <h1 style="color: #5865f2;">PhoenixCord</h1>
                    <p>Verification Successful!</p>
                </div>
            </body>
        `);
    } catch (error) {
        res.status(500).send('OAuth2 Error.');
    }
});

client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot) return;

    const isOwner = config.ownerIds.includes(message.author.id);

    if (message.content === '!setup') {
        if (!isOwner) return sendUnauthorizedEmbed(message);

        const authUrl = `https://discord.com/api/oauth2/authorize?client_id=${config.clientId}&redirect_uri=${encodeURIComponent(config.redirectUri)}&response_type=code&scope=identify%20guilds.join`;
        const embed = new EmbedBuilder()
            .setTitle('🛡️ Member Protection')
            .setDescription('Ensure you can always find your way back if our server is lost. Click below to verify.')
            .setColor(0x5865F2);

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel('Verify Account').setStyle(ButtonStyle.Link).setURL(authUrl)
        );
        await message.channel.send({ embeds: [embed], components: [row] });
    }

    if (message.content === '!pull') {
        if (!isOwner) return sendUnauthorizedEmbed(message);
        
        if (message.guild.id === config.guildId) {
            return message.reply("⚠️ **Security Error:** This command can only be used in a different (backup) server.");
        }

        let users = JSON.parse(fs.readFileSync(dbPath, 'utf8') || "[]");
        if (users.length === 0) return message.reply("The database is currently empty.");

        const progressEmbed = new EmbedBuilder()
            .setTitle('🔄 Restoration in Progress')
            .setDescription(`Targeting **${users.length}** members...`)
            .addFields(
                { name: 'Progress', value: `0 / ${users.length}`, inline: true },
                { name: 'Results', value: `✅ 0 Success | ❌ 0 Failed`, inline: true }
            )
            .setColor(0xFEE75C)
            .setFooter({ text: 'PhoenixCord Security Protocol' });

        const statusMessage = await message.channel.send({ embeds: [progressEmbed] });

        let successCount = 0;
        let failCount = 0;

        for (let i = 0; i < users.length; i++) {
            const user = users[i];
            try {
                await axios.put(
                    `https://discord.com/api/guilds/${message.guild.id}/members/${user.id}`,
                    { access_token: user.accessToken },
                    { headers: { Authorization: `Bot ${config.token}`, 'Content-Type': 'application/json' } }
                );
                successCount++;
            } catch (e) {
                failCount++;
            }

            const updatedEmbed = EmbedBuilder.from(progressEmbed)
                .setFields(
                    { name: 'Progress', value: `${i + 1} / ${users.length}`, inline: true },
                    { name: 'Results', value: `✅ ${successCount} Success | ❌ ${failCount} Failed`, inline: true }
                );
            
            await statusMessage.edit({ embeds: [updatedEmbed] });

            if (i < users.length - 1) await new Promise(r => setTimeout(r, 3000));
        }

        const finalEmbed = new EmbedBuilder()
            .setTitle('✅ Process Finished')
            .setDescription(`Restoration completed in **${message.guild.name}**.`)
            .addFields(
                { name: 'Final Success', value: `${successCount}`, inline: true },
                { name: 'Final Failures', value: `${failCount}`, inline: true }
            )
            .setColor(0x57F287);

        await statusMessage.edit({ embeds: [finalEmbed] });
    }
});

client.once(Events.ClientReady, (c) => console.log(`🚀 System Online: ${c.user.tag}`));
client.login(config.token);
app.listen(config.port, () => console.log(`🌐 API Server: Port ${config.port}`));