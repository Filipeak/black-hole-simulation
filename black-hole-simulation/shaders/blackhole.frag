#version 430 core


#define SAMPLES_PER_PIXEL 1

const float BLACK_HOLE_RADIUS = 1.0f;
const float BLACK_HOLE_RADIUS_SQ = BLACK_HOLE_RADIUS * BLACK_HOLE_RADIUS;
const float DISK_INNER_RADIUS = 3.0f * BLACK_HOLE_RADIUS;
const float DISK_OUTER_RADIUS = 10.0f * BLACK_HOLE_RADIUS;
const vec3 DISK_COLOR = vec3(1.0f, 0.6f, 0.2f);
const float DISK_INTENSITY_MULTIPLIER = 5.0f;
const int MAX_STEPS = 1000;
const float STEP_SIZE = 0.05f;


struct Ray
{
	vec3 origin;
	vec3 dir;
};


in vec2 TexCoords;

layout (location = 0) out vec4 FragColor;


uniform sampler2D u_ScreenTexture;
uniform samplerCube u_SkyboxTexture;
uniform uint u_SamplesPerPixel;
uniform uint u_AccumulationPasses;
uniform vec2 u_Resolution;
uniform uint u_FrameIndex;
uniform vec3 u_CameraPosition;
uniform mat4x4 u_CameraInverseProjection;
uniform mat4x4 u_CameraInverseView;


/**
 * REF: https://www.youtube.com/watch?v=5_RAHZQCPjE
 * REF: https://www.reedbeta.com/blog/hash-functions-for-gpu-rendering/
 */
uint pcg_hash(uint input)
{
	uint state = input * 747796405u + 2891336453u;
	uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
	return (word >> 22u) ^ word;
}

float random01(uint seed)
{
	uint hash = pcg_hash(seed);

	return float(hash) / 0xffffffffu;
}

float randomFloat(uint seed, float minf, float maxf)
{
	return random01(seed) * (maxf - minf) + minf;
}

vec2 randomVec2(uint seed, float minf, float maxf)
{
	return vec2(randomFloat(seed, minf, maxf), randomFloat(seed + 1, minf, maxf));
}


vec3 shadeDisk(vec3 hitPos, vec3 rayDir, float rs) {
    float r = length(hitPos);

    if (r < DISK_INNER_RADIUS || r > DISK_OUTER_RADIUS) {
        return vec3(0.0f);
    }

    vec3 up = vec3(0, 1, 0);
    vec3 tangent = normalize(cross(up, hitPos)); 
    
    float speed = sqrt(rs / (2.0f * r));
    speed = min(speed, 0.9f);

    vec3 gasVel = tangent * speed;
    float doppler = 1.0f - dot(rayDir, gasVel);
    float intensity = 1.0f / pow(doppler, 4.0f);

    return DISK_COLOR * intensity * DISK_INTENSITY_MULTIPLIER;
}

vec3 traceRay(Ray ray)
{
	vec3 pos = ray.origin;
	vec3 prevPos = pos;
	vec3 vel = ray.dir;

    vec3 h = cross(pos, vel);
    float h2 = dot(h, h);

    for (int i = 0; i < MAX_STEPS; i++) {
		prevPos = pos;

        float r2 = dot(pos, pos);
        float r = sqrt(r2);

        if (r2 < BLACK_HOLE_RADIUS_SQ) {
            return vec3(0.0f);
        }

        if (r > MAX_STEPS * STEP_SIZE) {
            break;
        }

        float accFactor = -1.5f * BLACK_HOLE_RADIUS * h2 / (r2 * r2 * r);
        vec3 acc = pos * accFactor;

        vel += acc * STEP_SIZE;
        pos += vel * STEP_SIZE;

		if (prevPos.y * pos.y < 0.0f) {
            float t = abs(prevPos.y) / (abs(prevPos.y) + abs(pos.y));
            vec3 hitPos = mix(prevPos, pos, t);
            vec3 diskColor = shadeDisk(hitPos, vel, BLACK_HOLE_RADIUS);

            if (length(diskColor) > 0.01f) {
                return diskColor;
            }
        }
    }

    return texture(u_SkyboxTexture, vel).rgb * 0.3f;
}

vec3 rayGen(uint seed)
{
	vec2 rayOffset = randomVec2(seed, -0.5f, 0.5f);
	vec2 coord = (gl_FragCoord.xy + rayOffset) / u_Resolution.xy * 2.0f - 1.0f;
	vec4 target = u_CameraInverseProjection * vec4(coord.x, coord.y, 1, 1);
	vec3 viewDir = vec3(u_CameraInverseView * vec4(normalize(vec3(target) / target.w), 0));

	vec3 startPos = u_CameraPosition;
	vec3 direction = viewDir;

	return traceRay(Ray(startPos, direction));
}


vec3 samplePixel()
{
	vec3 result = vec3(0, 0, 0);
	uint seed = uint(gl_FragCoord.y * u_Resolution.x + gl_FragCoord.x) * u_FrameIndex;

	for (int i = 0; i < SAMPLES_PER_PIXEL; i++)
	{
		seed += i;
		seed = pcg_hash(seed);

		result += rayGen(seed);
	}

	return result / SAMPLES_PER_PIXEL;
}

vec4 accumulatePixel(vec4 color)
{
	float passes = float(u_AccumulationPasses);

	return (texture(u_ScreenTexture, TexCoords) * passes + color) / (passes + 1);
}


void main()
{
	FragColor = accumulatePixel(vec4(samplePixel(), 1.0f));
}